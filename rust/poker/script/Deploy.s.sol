// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/ChipToken.sol";
import "../src/PokerCasino.sol";

contract DeployScript is Script {
    function run() external {
        // Grab the private key from your .env file
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");

        // The PolkaVM address you got from running node deploy.js
        address rustEngineAddress = 0xYourRustContractAddressHere; 

        vm.startBroadcast(deployerPrivateKey);

        // 1. Deploy the Token
        ChipToken token = new ChipToken();
        console.log("ChipToken deployed to:", address(token));

        // 2. Deploy the Casino, passing the Token and Rust Engine addresses
        PokerCasino casino = new PokerCasino(address(token), rustEngineAddress);
        console.log("PokerCasino deployed to:", address(casino));

        vm.stopBroadcast();
    }
}


// forge script script/Deploy.s.sol:DeployScript --rpc-url $RPC_URL --broadcast