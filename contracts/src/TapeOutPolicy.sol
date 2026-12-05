// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface ITransferPolicy {
    function allows(uint16 quantity, uint16 balance, uint8 used, uint8 limit, uint16 maximum, bool enabled)
        external view returns (bool);
}

interface ITapeOut {
    function circuitInfo(uint256) external view returns (uint32, uint32, uint32, uint32);
    function netlist(uint256) external view returns (bytes memory);
    function eval(uint256, bytes calldata) external view returns (bytes memory);
}

interface IFactory {
    function isCPU(address) external view returns (bool);
}

interface IBeacon {
    function implementation() external view returns (address);
}

contract TapeOutPolicy is ITransferPolicy {
    error CircuitIdentityChanged();
    error InvalidOutput();

    bytes32 public constant NETLIST_HASH = 0x74c60980dd72a8555fcefa863f60058b4ea7f6ee357ad9a3f8a9d9712c5133f0;
    address public constant FACTORY = 0x1f09DAeFA827f02CBb40967cc91b259763760761;
    address public immutable processor;
    address public constant BEACON = 0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C;
    address public constant IMPLEMENTATION = 0x977f217887E085D298Cb3819cDAD5A0ee35F29B2;
    bytes32 public constant PROCESSOR_HASH = 0x57aa306fd0be97087da3534e03398f5ff4efd533b5be4e45a405ce86fa6717d5;
    bytes32 public constant IMPLEMENTATION_HASH = 0x7a15c353205e5245f40f5f5524542a982a4bb3b9a28476e4f10845163f941b30;
    uint256 public immutable circuitId;

    constructor(address processorAddress, uint256 id) {
        if (block.chainid != 196) revert CircuitIdentityChanged();
        if (!IFactory(FACTORY).isCPU(processorAddress)) revert CircuitIdentityChanged();
        processor = processorAddress;
        circuitId = id;
        _verify();
    }

    function allows(uint16 quantity, uint16 balance, uint8 used, uint8 limit, uint16 maximum, bool enabled)
        external view returns (bool)
    {
        _verify();
        bytes memory input = abi.encodePacked(
            _littleEndian(quantity),
            _littleEndian(balance), used, limit,
            _littleEndian(maximum), enabled
        );
        bytes memory result = ITapeOut(processor).eval(circuitId, input);
        if (result.length != 1 || uint8(result[0]) > 1) revert InvalidOutput();
        return result[0] == 0x01;
    }

    function _littleEndian(uint16 word) private pure returns (bytes2) {
        // Both bytes are preserved. ABI packed fixed bytes are written most-significant byte first.
        return bytes2((word << 8) | (word >> 8));
    }

    function _verify() private view {
        if (processor.codehash != PROCESSOR_HASH || IBeacon(BEACON).implementation() != IMPLEMENTATION
            || IMPLEMENTATION.codehash != IMPLEMENTATION_HASH) revert CircuitIdentityChanged();
        (uint32 inputs, uint32 outputs, uint32 state, uint32 gates) = ITapeOut(processor).circuitInfo(circuitId);
        if (inputs != 65 || outputs != 1 || state != 0 || gates != 495
            || keccak256(ITapeOut(processor).netlist(circuitId)) != NETLIST_HASH) revert CircuitIdentityChanged();
    }
}
