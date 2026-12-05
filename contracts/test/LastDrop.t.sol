// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {LastDrop, LastDropLedger, IPaymentToken} from "../src/LastDrop.sol";
import {ITransferPolicy, ITapeOut, TapeOutPolicy} from "../src/TapeOutPolicy.sol";

interface Vm {
    function prank(address) external;
    function envOr(string calldata key, address defaultValue) external view returns (address);
    function warp(uint256) external;
    function deal(address, uint256) external;
    function expectRevert() external;
    function expectRevert(bytes4) external;
    function readFile(string calldata) external view returns (string memory);
    function parseJsonBytes(string calldata, string calldata) external pure returns (bytes memory);
    function mockCall(address, bytes calldata, bytes calldata) external;
    function mockCallRevert(address, bytes calldata, bytes calldata) external;
    function clearMockedCalls() external;
}

interface IMint {
    function mint(uint256, uint256) external payable;
    function mintPrice() external view returns (uint256);
    function protocolFee() external view returns (uint256);
    function creator() external view returns (address);
    function protocolWallet() external view returns (address);
    function owed(address) external view returns (uint256);
}

interface IRegisterCircuit is ITapeOut {
    function tapeout(bytes calldata, uint32, uint32) external payable returns (uint256);
    function TAPEOUT_FEE() external view returns (uint256);
    function TREASURY() external view returns (address);
}

contract LocalPolicy is ITransferPolicy {
    bool private fail;
    bool private deny;

    function configure(bool failure, bool denial) external { fail = failure; deny = denial; }

    function allows(uint16 quantity, uint16 balance, uint8 used, uint8 limit, uint16 maximum, bool enabled)
        external view returns (bool)
    {
        require(!fail);
        return !deny && enabled && quantity > 0 && quantity <= balance && quantity <= maximum && used < limit;
    }
}

contract LocalToken is IPaymentToken {
    mapping(address => uint256) public balanceOf;
    mapping(address => uint256) public allowance;
    bool private shortPay;

    function mint(address to, uint256 units) external { balanceOf[to] += units; }
    function approve(address, uint256 amount) external returns (bool) { allowance[msg.sender] = amount; return true; }
    function setShortPay(bool value) external { shortPay = value; }
    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        allowance[from] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += shortPay ? amount - 1 : amount;
        return true;
    }
}

abstract contract Journey {
    Vm internal constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address internal constant SELLER = address(0xA11CE);
    address internal constant BUYER = address(0xB0B);
    address internal constant OTHER = address(0xC0FFEE);
    LastDropLedger internal ledger;
    uint64 internal expiry;

    function start(uint8 limit, bool resale) internal {
        ledger.registerMerchant("Controlled coworking operator");
        ledger.createService("Coworking day pass");
        expiry = uint64(block.timestamp + 3 days);
        ledger.createPackage(LastDropLedger.Package(1, expiry, 10, 6, resale ? 1000 : 0, limit, true, resale));
        ledger.issue(1, SELLER);
    }

    function consume(uint256 lot, address owner, uint16 units) internal {
        vm.prank(owner);
        uint256 request = ledger.requestRedemption(lot, units, uint64(block.timestamp + 1 hours));
        ledger.redeem(request);
    }

    function balance(uint256 id) internal view returns (uint16 units) {
        (,,,,,units) = ledger.lots(id);
    }

    function assertSplit() internal {
        uint256 gasBefore = gasleft();
        vm.prank(SELLER);
        uint256 child = ledger.transfer(1, BUYER, 3);
        emit log_named_uint("split gas measured inside test", gasBefore - gasleft());
        (address owner, uint256 packageId, uint256 root, uint256 parent, uint16 initial, uint16 remaining) = ledger.lots(child);
        require(owner == BUYER && packageId == 1 && root == 1 && parent == 1 && initial == 3 && remaining == 3);
        (,uint64 inherited,,,,,,) = ledger.packages(packageId);
        require(inherited == expiry && balance(1) == 3);
        consume(child, BUYER, 1);
        (uint16 redeemed, uint8 transfers) = ledger.roots(1);
        require(redeemed == 5 && transfers == 1 && balance(1) + balance(child) + redeemed == 10);
    }

    event log_named_uint(string key, uint256 value);
}

contract LocalTest is Journey {
    LocalPolicy private engine;
    LocalToken private token;

    function setUp() public {
        engine = new LocalPolicy();
        token = new LocalToken();
        ledger = new LastDropLedger(engine, token);
        start(1, true);
    }

    function testJourneyAndRootBudget() public {
        consume(1, SELLER, 4);
        assertSplit();
        vm.expectRevert(LastDropLedger.PolicyDenied.selector);
        vm.prank(BUYER);
        ledger.transfer(2, OTHER, 1);
        vm.expectRevert(LastDropLedger.Invalid.selector);
        vm.prank(SELLER);
        ledger.requestRedemption(1, 4, uint64(block.timestamp + 1 hours));
    }

    function testUnauthorizedAndReplayAndExpiry() public {
        vm.expectRevert(LastDropLedger.Unauthorized.selector);
        vm.prank(OTHER);
        ledger.issue(1, OTHER);
        vm.expectRevert(LastDropLedger.Unauthorized.selector);
        vm.prank(OTHER);
        ledger.transfer(1, OTHER, 1);
        vm.prank(SELLER);
        uint256 req = ledger.requestRedemption(1, 4, uint64(block.timestamp + 1 hours));
        vm.expectRevert(LastDropLedger.Unauthorized.selector);
        vm.prank(OTHER);
        ledger.redeem(req);
        ledger.redeem(req);
        vm.expectRevert(LastDropLedger.Invalid.selector);
        ledger.redeem(req);
        vm.warp(expiry - 1 hours);
        vm.prank(SELLER);
        uint256 last = ledger.requestRedemption(1, 1, expiry);
        vm.warp(expiry);
        vm.expectRevert(LastDropLedger.Expired.selector);
        ledger.redeem(last);
        vm.expectRevert(LastDropLedger.Expired.selector);
        vm.prank(SELLER);
        ledger.transfer(1, BUYER, 1);
    }

    function testCircuitDenialAndFailure() public {
        engine.configure(false, true);
        vm.expectRevert(LastDropLedger.PolicyDenied.selector);
        vm.prank(SELLER);
        ledger.transfer(1, BUYER, 1);
        engine.configure(true, false);
        vm.expectRevert();
        vm.prank(SELLER);
        ledger.transfer(1, BUYER, 1);
        require(balance(1) == 10 && ledger.lotCount() == 1);
    }

    function testAtomicSaleAndFee() public {
        consume(1, SELLER, 4);
        vm.prank(SELLER);
        uint256 offer = ledger.createOffer(1, 6, 45_000_000, uint64(block.timestamp + 1 days), BUYER);
        token.mint(BUYER, 45_000_000);
        vm.prank(BUYER);
        token.approve(address(ledger), 45_000_000);
        token.setShortPay(true);
        vm.expectRevert(LastDropLedger.PaymentFailed.selector);
        vm.prank(BUYER);
        ledger.acceptOffer(offer, 45_000_000);
        require(balance(1) == 6 && token.balanceOf(BUYER) == 45_000_000 && ledger.lotCount() == 1);
        token.setShortPay(false);
        vm.prank(BUYER);
        uint256 child = ledger.acceptOffer(offer, 45_000_000);
        require(token.balanceOf(BUYER) == 0 && token.balanceOf(SELLER) == 40_500_000);
        require(token.balanceOf(address(this)) == 4_500_000 && balance(child) == 6 && balance(1) == 0);
        vm.expectRevert(LastDropLedger.Invalid.selector);
        vm.prank(BUYER);
        ledger.acceptOffer(offer, 45_000_000);
    }

    function testStaleAndCancelledOffers() public {
        vm.prank(SELLER);
        uint256 offer = ledger.createOffer(1, 6, 45, uint64(block.timestamp + 1 hours), BUYER);
        consume(1, SELLER, 5);
        vm.expectRevert(LastDropLedger.PolicyDenied.selector);
        vm.prank(BUYER);
        ledger.acceptOffer(offer, 45);
        vm.prank(SELLER);
        ledger.cancelOffer(offer);
        vm.expectRevert(LastDropLedger.Invalid.selector);
        vm.prank(BUYER);
        ledger.acceptOffer(offer, 45);
    }

    function testFuzzConservation(uint16 beforeTransfer, uint16 quantity, uint16 childRedemption) public {
        beforeTransfer = uint16(uint256(beforeTransfer) % 10);
        if (beforeTransfer != 0) consume(1, SELLER, beforeTransfer);
        uint16 available = balance(1);
        uint16 cap = available < 6 ? available : 6;
        quantity = uint16(uint256(quantity) % cap + 1);
        vm.prank(SELLER);
        uint256 child = ledger.transfer(1, BUYER, quantity);
        childRedemption = uint16(uint256(childRedemption) % quantity + 1);
        consume(child, BUYER, childRedemption);
        (uint16 redeemed,) = ledger.roots(1);
        require(redeemed + balance(1) + balance(child) == 10);
    }
}

contract XLayerForkTest is Journey {
    IRegisterCircuit private constant cerebr = IRegisterCircuit(0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF);
    IRegisterCircuit private constant tapeId = IRegisterCircuit(0xA93E807fAB41431827EBBa57443Fb687a95E2AA3);
    IMint private constant tapeIdTransistors = IMint(0xD346843f023a63770f6f2c2d729920Eaa1de2A96);

    function testActualTapeOut() public {
        require(block.chainid == 196);
        IRegisterCircuit processor = IRegisterCircuit(vm.envOr("LASTDROP_PROCESSOR", address(tapeId)));
        IMint transistors = IMint(vm.envOr("LASTDROP_TRANSISTORS", address(tapeIdTransistors)));
        require(keccak256(cerebr.eval(1, hex"03")) == keccak256(hex"01"));
        require(keccak256(cerebr.eval(1, hex"01")) == keccak256(hex"00"));
        uint256 id = register(processor, transistors);
        uint256 gasBefore = gasleft();
        ledger = new LastDrop(address(processor), id);
        emit log_named_uint("ledger creation gas measured inside test", gasBefore - gasleft());
        start(2, true);
        consume(1, SELLER, 4);
        ITransferPolicy engine = ledger.policyEngine();
        require(engine.allows(3, 6, 0, 2, 6, true));
        require(engine.allows(65535, 65535, 254, 255, 65535, true));
        require(!engine.allows(7, 6, 0, 2, 10, true));
        require(!engine.allows(3, 6, 2, 2, 6, true));
        require(!engine.allows(3, 6, 0, 2, 2, true));
        require(!engine.allows(0, 6, 0, 2, 6, true));
        require(!engine.allows(3, 6, 0, 2, 6, false));
        assertSplit();

        vm.expectRevert(LastDropLedger.PolicyDenied.selector);
        vm.prank(SELLER);
        ledger.transfer(1, OTHER, 4);
        require(balance(1) == 3 && ledger.lotCount() == 2);

        vm.mockCall(address(processor), abi.encodeWithSelector(ITapeOut.eval.selector), abi.encode(hex"02"));
        vm.expectRevert(TapeOutPolicy.InvalidOutput.selector);
        vm.prank(SELLER);
        ledger.transfer(1, OTHER, 1);
        require(balance(1) == 3 && ledger.lotCount() == 2);
        vm.clearMockedCalls();

        vm.expectRevert();
        processor.eval(type(uint256).max, hex"030006000002060001");
        bytes memory failure = abi.encodeWithSignature("Error(string)", "evaluation unavailable");
        vm.mockCallRevert(address(processor), abi.encodeWithSelector(ITapeOut.eval.selector), failure);
        vm.expectRevert();
        vm.prank(SELLER);
        ledger.transfer(1, OTHER, 1);
        require(balance(1) == 3 && ledger.lotCount() == 2);
        (,uint8 used) = ledger.roots(1);
        require(used == 1);
        vm.clearMockedCalls();
    }

    function register(IRegisterCircuit processor, IMint transistors) private returns (uint256 id) {
        bytes memory netlist = vm.parseJsonBytes(vm.readFile("evidence/tapeout/lastdrop-policy.json"), ".netlist");
        address circuitAuthor = address(0xD09);
        vm.deal(circuitAuthor, 1 ether);
        uint256 nandCost = transistors.mintPrice() * 495 + transistors.protocolFee();
        uint256 tapeOutCost = processor.TAPEOUT_FEE();
        emit log_named_uint("NAND purchase value in wei", nandCost);
        emit log_named_uint("TapeOut registration value in wei", tapeOutCost);
        address treasury = processor.TREASURY();
        uint256 treasuryBefore = treasury.balance;
        address creator = transistors.creator();
        address protocolWallet = transistors.protocolWallet();
        uint256 creatorBefore = transistors.owed(creator);
        uint256 protocolBefore = transistors.owed(protocolWallet);
        uint256 gasBefore = gasleft();
        vm.prank(circuitAuthor);
        transistors.mint{value: nandCost}(0, 495);
        emit log_named_uint("mint gas measured inside test", gasBefore - gasleft());
        require(creator != protocolWallet);
        require(transistors.owed(creator) - creatorBefore == 495 * transistors.mintPrice());
        require(transistors.owed(protocolWallet) - protocolBefore == transistors.protocolFee());
        gasBefore = gasleft();
        vm.prank(circuitAuthor);
        id = processor.tapeout{value: tapeOutCost}(netlist, 65, 1);
        emit log_named_uint("registration gas measured inside test", gasBefore - gasleft());
        emit log_named_uint("fork-only circuit ID", id);
        require(treasury.balance - treasuryBefore == tapeOutCost);

    }

}

contract LifecycleHandler {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    LastDropLedger private immutable ledger;

    constructor(LastDropLedger target) { ledger = target; }

    function move(uint256 seed, uint16 quantity, address recipient) external {
        uint256 id = 1 + seed % ledger.lotCount();
        (address owner,,,,,uint16 units) = ledger.lots(id);
        if (units == 0 || recipient == address(0) || recipient == owner) return;
        uint16 bound = units > 6 ? 6 : units;
        vm.prank(owner);
        try ledger.transfer(id, recipient, uint16(uint256(quantity) % bound + 1)) {} catch {}
    }

    function redeem(uint256 seed, uint16 quantity) external {
        uint256 id = 1 + seed % ledger.lotCount();
        (address owner,,,,,uint16 units) = ledger.lots(id);
        if (units == 0) return;
        vm.prank(owner);
        uint256 request = ledger.requestRedemption(id, uint16(uint256(quantity) % units + 1), uint64(block.timestamp + 1 hours));
        vm.prank(address(this));
        ledger.redeem(request);
    }

    function initialize(address firstHolder) external {
        require(ledger.lotCount() == 0);
        ledger.registerMerchant("Invariant merchant");
        ledger.createService("Coworking day");
        ledger.createPackage(LastDropLedger.Package(1, uint64(block.timestamp + 3 days), 10, 6, 0, 12, true, false));
        ledger.issue(1, firstHolder);
    }
}

contract InvariantTest is Journey {
    LifecycleHandler private handler;

    function setUp() public {
        ledger = new LastDropLedger(new LocalPolicy(), IPaymentToken(address(0)));
        handler = new LifecycleHandler(ledger);
        handler.initialize(SELLER);
    }

    function targetContracts() external view returns (address[] memory targets) {
        targets = new address[](1);
        targets[0] = address(handler);
    }

    struct FuzzSelector { address addr; bytes4[] selectors; }

    function targetSelectors() external view returns (FuzzSelector[] memory targets) {
        bytes4[] memory selectors = new bytes4[](2);
        selectors[0] = handler.move.selector;
        selectors[1] = handler.redeem.selector;
        targets = new FuzzSelector[](1);
        targets[0] = FuzzSelector(address(handler), selectors);
    }

    function invariant_rootConservationAndTransferBudget() public view {
        (uint16 redeemed, uint8 transfers) = ledger.roots(1);
        uint256 outstanding;
        for (uint256 i = 1; i <= ledger.lotCount(); ++i) {
            (,uint256 packageId, uint256 root,,,uint16 remaining) = ledger.lots(i);
            require(packageId == 1 && root == 1);
            outstanding += remaining;
        }
        require(uint256(redeemed) + outstanding == 10 && transfers <= 12);
        require(ledger.lotCount() == uint256(transfers) + 1);
    }
}
