// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ITransferPolicy, TapeOutPolicy} from "./TapeOutPolicy.sol";

interface IPaymentToken {
    function balanceOf(address account) external view returns (uint256);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract LastDropLedger {
    error Unauthorized();
    error Invalid();
    error Expired();
    error PolicyDenied();
    error PaymentFailed();
    error Reentrant();

    struct Service { address merchant; string name; }
    struct Package {
        uint256 service;
        uint64 expiry;
        uint16 units;
        uint16 maxPerTransfer;
        uint16 feeBps;
        uint8 transferLimit;
        bool transferable;
        bool resale;
    }
    struct Lot {
        address owner;
        uint256 packageId;
        uint256 root;
        uint256 parent;
        uint16 initial;
        uint16 remaining;
    }
    struct Root { uint16 redeemed; uint8 transfers; }
    struct Offer {
        uint256 lotId;
        address seller;
        address buyer;
        uint96 price;
        uint64 deadline;
        uint16 units;
        bool closed;
    }
    struct Request { uint256 lotId; address owner; uint64 deadline; uint16 units; bool closed; }

    ITransferPolicy public immutable policyEngine;
    IPaymentToken public immutable paymentAsset;
    uint256 private entered;
    uint256 public serviceCount;
    uint256 public packageCount;
    uint256 public lotCount;
    uint256 public offerCount;
    uint256 public requestCount;
    mapping(address => string) public merchants;
    mapping(uint256 => Service) public services;
    mapping(uint256 => Package) public packages;
    mapping(uint256 => Lot) public lots;
    mapping(uint256 => Root) public roots;
    mapping(uint256 => Offer) public offers;
    mapping(uint256 => Request) public requests;
    mapping(address => uint256[]) private ownedLots;

    event MerchantRegistered(address indexed merchant, string name);
    event ServiceCreated(uint256 indexed serviceId, address indexed merchant);
    event PackageCreated(uint256 indexed packageId, uint256 indexed serviceId);
    event Issued(uint256 indexed lotId, uint256 indexed packageId, address indexed owner, uint16 units);
    event Moved(uint256 indexed source, uint256 indexed destination, address indexed recipient, uint16 units);
    event OfferCreated(uint256 indexed offerId, uint256 indexed lotId);
    event OfferClosed(uint256 indexed offerId);
    event Sold(uint256 indexed offerId, uint256 indexed lotId, address indexed buyer, uint96 price, uint256 merchantFee);
    event RedemptionRequested(uint256 indexed requestId, uint256 indexed lotId);
    event RedemptionCancelled(uint256 indexed requestId);
    event Redeemed(uint256 indexed requestId, uint256 indexed lotId, address indexed merchant, uint16 units);

    constructor(ITransferPolicy engine, IPaymentToken asset) {
        if (address(engine).code.length == 0 || (address(asset) != address(0) && address(asset).code.length == 0)) revert Invalid();
        policyEngine = engine;
        paymentAsset = asset;
    }

    modifier nonReentrant() {
        if (entered != 0) revert Reentrant();
        entered = 1;
        _;
        entered = 0;
    }

    function registerMerchant(string calldata name) external {
        if (bytes(merchants[msg.sender]).length != 0 || bytes(name).length == 0 || bytes(name).length > 80) revert Invalid();
        merchants[msg.sender] = name;
        emit MerchantRegistered(msg.sender, name);
    }

    function createService(string calldata name) external returns (uint256 id) {
        if (bytes(merchants[msg.sender]).length == 0) revert Unauthorized();
        if (bytes(name).length == 0 || bytes(name).length > 80) revert Invalid();
        id = ++serviceCount;
        services[id] = Service(msg.sender, name);
        emit ServiceCreated(id, msg.sender);
    }

    function createPackage(Package calldata terms) external returns (uint256 id) {
        if (services[terms.service].merchant != msg.sender) revert Unauthorized();
        if (terms.expiry <= block.timestamp || terms.units == 0 || terms.maxPerTransfer > terms.units
            || terms.feeBps > 2000 || (!terms.resale && terms.feeBps != 0)
            || (terms.resale && (!terms.transferable || address(paymentAsset) == address(0)))
            || (terms.transferable && (terms.transferLimit == 0 || terms.maxPerTransfer == 0))) revert Invalid();
        id = ++packageCount;
        packages[id] = terms;
        emit PackageCreated(id, terms.service);
    }

    function issue(uint256 packageId, address owner) external returns (uint256 id) {
        Package storage terms = packages[packageId];
        if (services[terms.service].merchant != msg.sender) revert Unauthorized();
        if (owner == address(0)) revert Invalid();
        if (block.timestamp >= terms.expiry) revert Expired();
        id = lotCount + 1;
        _newLot(owner, packageId, id, 0, terms.units);
        emit Issued(id, packageId, owner, terms.units);
    }

    function lotsOf(address owner, uint256 offset, uint256 limit) external view returns (uint256[] memory ids) {
        uint256[] storage entries = ownedLots[owner];
        if (offset >= entries.length) return new uint256[](0);
        uint256 size = entries.length - offset;
        if (size > limit) size = limit;
        if (size > 100) size = 100;
        ids = new uint256[](size);
        for (uint256 i; i < size; ++i) ids[i] = entries[offset + i];
    }

    function transfer(uint256 id, address recipient, uint16 units) external nonReentrant returns (uint256) {
        if (lots[id].owner != msg.sender) revert Unauthorized();
        return _move(id, recipient, units);
    }

    function createOffer(uint256 id, uint16 units, uint96 price, uint64 deadline, address buyer)
        external returns (uint256 offerId)
    {
        Lot storage lot = lots[id];
        if (lot.owner != msg.sender) revert Unauthorized();
        Package storage terms = packages[lot.packageId];
        if (!terms.resale || price == 0 || deadline <= block.timestamp || deadline > terms.expiry
            || buyer == msg.sender) revert Invalid();
        _authorize(lot, units);
        offerId = ++offerCount;
        offers[offerId] = Offer(id, msg.sender, buyer, price, deadline, units, false);
        emit OfferCreated(offerId, id);
    }

    function cancelOffer(uint256 id) external {
        Offer storage offer = offers[id];
        if (offer.seller != msg.sender) revert Unauthorized();
        if (offer.closed) revert Invalid();
        offer.closed = true;
        emit OfferClosed(id);
    }

    function acceptOffer(uint256 id, uint96 expectedPrice) external nonReentrant returns (uint256 newLot) {
        Offer storage offer = offers[id];
        if (offer.closed || offer.price == 0 || offer.price != expectedPrice) revert Invalid();
        if (block.timestamp >= offer.deadline) revert Expired();
        if (offer.buyer != address(0) && offer.buyer != msg.sender) revert Unauthorized();
        Lot storage lot = lots[offer.lotId];
        if (lot.owner != offer.seller) revert Unauthorized();
        Package storage terms = packages[lot.packageId];
        address merchant = services[terms.service].merchant;
        uint256 fee = uint256(offer.price) * terms.feeBps / 10_000;
        if (fee != 0 && merchant == msg.sender) revert Invalid();
        offer.closed = true;
        newLot = _move(offer.lotId, msg.sender, offer.units);
        _pay(offer.seller, uint256(offer.price) - fee);
        _pay(merchant, fee);
        emit Sold(id, newLot, msg.sender, offer.price, fee);
    }

    function requestRedemption(uint256 id, uint16 units, uint64 deadline) external returns (uint256 requestId) {
        Lot storage lot = lots[id];
        if (lot.owner != msg.sender) revert Unauthorized();
        if (deadline <= block.timestamp || deadline > block.timestamp + 1 days || deadline > packages[lot.packageId].expiry
            || units == 0 || units > lot.remaining) revert Invalid();
        requestId = ++requestCount;
        requests[requestId] = Request(id, msg.sender, deadline, units, false);
        emit RedemptionRequested(requestId, id);
    }

    function cancelRedemption(uint256 id) external {
        Request storage request = requests[id];
        if (request.owner != msg.sender) revert Unauthorized();
        if (request.closed) revert Invalid();
        request.closed = true;
        emit RedemptionCancelled(id);
    }

    function redeem(uint256 id) external {
        Request storage request = requests[id];
        Lot storage lot = lots[request.lotId];
        Package storage terms = packages[lot.packageId];
        if (services[terms.service].merchant != msg.sender || lot.owner != request.owner) revert Unauthorized();
        if (request.closed || request.units == 0 || request.units > lot.remaining) revert Invalid();
        if (block.timestamp >= request.deadline || block.timestamp >= terms.expiry) revert Expired();
        request.closed = true;
        lot.remaining -= request.units;
        roots[lot.root].redeemed += request.units;
        emit Redeemed(id, request.lotId, msg.sender, request.units);
    }

    function _authorize(Lot storage lot, uint16 units) private view {
        Package storage terms = packages[lot.packageId];
        if (block.timestamp >= terms.expiry) revert Expired();
        uint8 used = roots[lot.root].transfers;
        if (!policyEngine.allows(units, lot.remaining, used, terms.transferLimit, terms.maxPerTransfer, terms.transferable)
            || units == 0 || units > lot.remaining || units > terms.maxPerTransfer || !terms.transferable
            || used >= terms.transferLimit) revert PolicyDenied();
    }

    function _move(uint256 id, address recipient, uint16 units) private returns (uint256 newId) {
        Lot storage lot = lots[id];
        if (recipient == address(0) || recipient == lot.owner) revert Invalid();
        _authorize(lot, units);
        lot.remaining -= units;
        ++roots[lot.root].transfers;
        newId = _newLot(recipient, lot.packageId, lot.root, id, units);
        emit Moved(id, newId, recipient, units);
    }

    function _newLot(address owner, uint256 packageId, uint256 root, uint256 parent, uint16 units)
        private returns (uint256 id)
    {
        id = ++lotCount;
        lots[id] = Lot(owner, packageId, root, parent, units, units);
        ownedLots[owner].push(id);
    }

    function _pay(address to, uint256 amount) private {
        if (amount == 0) return;
        uint256 senderBefore = paymentAsset.balanceOf(msg.sender);
        uint256 recipientBefore = paymentAsset.balanceOf(to);
        if (!paymentAsset.transferFrom(msg.sender, to, amount)
            || paymentAsset.balanceOf(msg.sender) + amount != senderBefore
            || paymentAsset.balanceOf(to) != recipientBefore + amount) revert PaymentFailed();
    }
}

contract LastDrop is LastDropLedger {
    address public constant NATIVE_USDC = 0xB6CEceAB302E2E4948951eE7843FC24E92933061;

    constructor(address processor, uint256 circuitId)
        LastDropLedger(new TapeOutPolicy(processor, circuitId), IPaymentToken(NATIVE_USDC)) {}
}
