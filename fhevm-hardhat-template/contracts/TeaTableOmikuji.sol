// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint8, euint16, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/**
 * @title TeaTableOmikuji
 * @notice A privacy-preserving tea fortune drawing dApp using FHEVM
 * @dev Users draw fortunes by selecting encrypted tea types, receiving encrypted random fortune numbers
 */
contract TeaTableOmikuji is ZamaEthereumConfig {
    // Structure to store a user's fortune
    struct Fortune {
        euint16 fortuneNumber; // Encrypted fortune number (0-99)
        euint8 teaTypeId;      // Encrypted tea type ID (1-6)
        uint256 timestamp;     // Draw timestamp
    }

    // Mapping: user address => array of fortunes
    mapping(address => Fortune[]) private userFortunes;

    // Counter for total fortunes drawn
    uint256 public totalFortunesDrawn;

    // Events
    event FortuneDrawn(
        address indexed user,
        uint256 indexed requestId,
        uint256 timestamp
    );

    /**
     * @notice Draw a new fortune with encrypted tea type
     * @param inputEuint8 Encrypted tea type ID (1-6)
     * @param inputProof Proof for encrypted input
     * @return requestId The index of the newly drawn fortune
     */
    function drawFortune(
        externalEuint8 inputEuint8,
        bytes calldata inputProof
    ) external returns (uint256 requestId) {
        // Convert encrypted input to euint8
        euint8 teaTypeId = FHE.fromExternal(inputEuint8, inputProof);

        // Generate encrypted random fortune number
        euint16 randomNumber = FHE.randEuint16();
        
        // Bound to 0-99 range using modulo with plaintext divisor
        euint16 boundedFortuneNumber = FHE.rem(randomNumber, 100);

        // Store the fortune
        Fortune memory newFortune = Fortune({
            fortuneNumber: boundedFortuneNumber,
            teaTypeId: teaTypeId,
            timestamp: block.timestamp
        });

        userFortunes[msg.sender].push(newFortune);
        requestId = userFortunes[msg.sender].length - 1;

        // Get the stored fortune to authorize the actual stored handles
        Fortune storage storedFortune = userFortunes[msg.sender][requestId];

        // Allow the user to decrypt their own fortune (using stored handles)
        FHE.allow(storedFortune.fortuneNumber, msg.sender);
        FHE.allow(storedFortune.teaTypeId, msg.sender);

        // Allow the contract to access these values for future queries
        FHE.allowThis(storedFortune.fortuneNumber);
        FHE.allowThis(storedFortune.teaTypeId);

        totalFortunesDrawn++;

        emit FortuneDrawn(msg.sender, requestId, block.timestamp);

        return requestId;
    }

    /**
     * @notice Get the count of fortunes drawn by a user
     * @param user The user address
     * @return count Number of fortunes drawn
     */
    function getUserFortuneCount(address user) external view returns (uint256) {
        return userFortunes[user].length;
    }

    /**
     * @notice Get a specific fortune by index for a user
     * @param user The user address
     * @param index The fortune index
     * @return fortuneNumber Encrypted fortune number
     * @return teaTypeId Encrypted tea type ID
     * @return timestamp Draw timestamp
     */
    function getUserFortune(
        address user,
        uint256 index
    ) external view returns (euint16 fortuneNumber, euint8 teaTypeId, uint256 timestamp) {
        require(index < userFortunes[user].length, "Fortune index out of bounds");
        
        Fortune memory fortune = userFortunes[user][index];
        
        return (fortune.fortuneNumber, fortune.teaTypeId, fortune.timestamp);
    }

    /**
     * @notice Get all fortune timestamps for a user (for history page)
     * @param user The user address
     * @return timestamps Array of timestamps
     */
    function getUserFortuneTimestamps(address user) external view returns (uint256[] memory) {
        uint256 count = userFortunes[user].length;
        uint256[] memory timestamps = new uint256[](count);
        
        for (uint256 i = 0; i < count; i++) {
            timestamps[i] = userFortunes[user][i].timestamp;
        }
        
        return timestamps;
    }

    /**
     * @notice Allow user to decrypt a specific fortune (in case permission was lost)
     * @param index The fortune index
     */
    function reauthorizeFortune(uint256 index) external {
        require(index < userFortunes[msg.sender].length, "Fortune index out of bounds");
        
        Fortune memory fortune = userFortunes[msg.sender][index];
        
        FHE.allow(fortune.fortuneNumber, msg.sender);
        FHE.allow(fortune.teaTypeId, msg.sender);
    }
}

// Updated: FHEVM dependencies upgraded to latest stable versions
