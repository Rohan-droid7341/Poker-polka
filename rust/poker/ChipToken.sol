// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

// We use the standard OpenZeppelin library for secure token mechanics
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/token/ERC20/ERC20.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/master/contracts/access/Ownable.sol";

contract ChipToken is ERC20, Ownable {
    
    // Deploys the token and gives the creator an initial supply
    constructor() ERC20("Casino Chip", "CHIP") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }

    // A hackathon-friendly faucet function. 
    // Anyone can call this to get 1,000 free chips to play the game.
    // (Remove or restrict this for mainnet!)
    function mintFaucet() external {
        _mint(msg.sender, 1000 * 10 ** decimals());
    }
}