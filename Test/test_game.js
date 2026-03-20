const { ethers } = require("ethers");

// --- YOUR CONFIGURATION ---
const RPC_URL = "https://eth-rpc-testnet.polkadot.io";
const PRIVATE_KEY = "";
const CHIP_ADDRESS = "0x84cBf68a7BfDeb13CEAbB546c44f82054C6B2F1c";
const CASINO_ADDRESS = "0xe5AF43a385Ca8A5107b39bC1f77d7702af23B4dF";


const chipAbi = [
    "function mintFaucet() external",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function balanceOf(address account) external view returns (uint256)"
];

const casinoAbi = [
    // Banking & Sessions
    "function deposit(uint256 amount) external",
    "function withdraw(uint256 amount) external",
    "function createSession(address tempKey, uint256 allowance, uint256 duration) external",
    "function tableBalances(address) external view returns (uint256)",
    // Gameplay
    "function startHand(uint256 ante) external",
    "function playTurn(uint8 action, uint256 betAmount) external",
    "function resolveHand() external",
    // Events
    "event HandStarted(address indexed player, bytes userCards)",
    "event TurnPlayed(address indexed player, uint256 potSize, bytes communityCards)",
    "event ShowdownResolved(address indexed player, uint8 winnerId, uint256 payout)"
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
    console.log("🚀 Starting Full Integration Test Suite...\n");

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const mainWallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    // Create a temporary wallet to act as our "Session Key"
    const sessionWallet = ethers.Wallet.createRandom().connect(provider);
    console.log(`🔑 Generated Session Key: ${sessionWallet.address}`);

    const chipToken = new ethers.Contract(CHIP_ADDRESS, chipAbi, mainWallet);
    const casinoMain = new ethers.Contract(CASINO_ADDRESS, casinoAbi, mainWallet);
    
    // Create a version of the casino contract connected to the Session Key
    const casinoSession = new ethers.Contract(CASINO_ADDRESS, casinoAbi, sessionWallet);

    const depositAmount = ethers.parseUnits("500", 18);
    const sessionAllowance = ethers.parseUnits("200", 18);
    const anteAndBet = ethers.parseUnits("10", 18);

    // Fetch the current cheap network gas price dynamically
const feeData = await provider.getFeeData();

const txConfig = { 
    gasLimit: 500000, // Lowered to a standard limit
    type: 0,           // Keep Legacy format for Polkadot
    gasPrice: feeData.gasPrice || ethers.parseUnits("20", "gwei") 
};

    try {
        // ==========================================
        // PHASE 1: BANKING & SETUP
        // ==========================================
        console.log("🏦 [PHASE 1] Banking & Session Setup");
        // --- ADD THESE 5 LINES HERE ---
        console.log("   -> Funding Session Key with native gas for transactions...");
        const fundTx = await mainWallet.sendTransaction({
            to: sessionWallet.address,
            value: ethers.parseEther("3"), // Send 0.05 native tokens for gas
            ...txConfig
        });
        await fundTx.wait();
        
        console.log("   -> Minting CHIP & Approving Casino...");
        await (await chipToken.mintFaucet(txConfig)).wait();
        await (await chipToken.approve(CASINO_ADDRESS, depositAmount, txConfig)).wait();

        console.log("   -> Depositing 500 CHIP to the table...");
        await (await casinoMain.deposit(depositAmount, txConfig)).wait();

        console.log("   -> Creating 1-Hour Session Key (Allowance: 200 CHIP)...");
        await (await casinoMain.createSession(sessionWallet.address, sessionAllowance, 3600, txConfig)).wait();
        
        // Give the network a second to breathe
        await sleep(2000); 

        // --- ADD THESE TWO LINES ---
        let sessionBal = await provider.getBalance(sessionWallet.address);
        console.log(`   💰 Session Wallet Gas Balance: ${ethers.formatEther(sessionBal)} Native Tokens`);
        

        // ==========================================
        // PHASE 2: GAMEPLAY (USING SESSION KEY)
        // ==========================================
        console.log("\n🎮 [PHASE 2] Gameplay Loop (Testing Rust AI & Math)");
        
        // Notice we are using casinoSession now, not casinoMain!
        console.log("   -> [RUST CMD 1] Starting Hand (Ante: 10)...");
        let tx = await casinoSession.startHand(anteAndBet, txConfig);
        let receipt = await tx.wait();
        let event = casinoSession.interface.parseLog(receipt.logs[0]);
        console.log(`      🎴 Dealt Hole Cards: ${event.args.userCards}`);

        await sleep(2000);

        console.log("   -> [RUST CMD 2] Betting 10 CHIP (Dealing Flop)...");
        tx = await casinoSession.playTurn(1, anteAndBet, txConfig); 
        receipt = await tx.wait();
        event = casinoSession.interface.parseLog(receipt.logs[0]);
        console.log(`      🤖 CPUs responded. Pot Size is now: ${ethers.formatUnits(event.args.potSize, 18)} CHIP`);
        console.log(`      🃏 Flop Dealt: ${event.args.communityCards}`);

        await sleep(2000);

        console.log("   -> [RUST CMD 2] Checking (Dealing Turn)...");
        tx = await casinoSession.playTurn(1, 0, txConfig); 
        receipt = await tx.wait();
        event = casinoSession.interface.parseLog(receipt.logs[0]);
        console.log(`      🃏 Turn Dealt: ${event.args.communityCards}`);

        await sleep(2000);

        console.log("   -> [RUST CMD 2] Checking (Dealing River)...");
        tx = await casinoSession.playTurn(1, 0, txConfig); 
        receipt = await tx.wait();
        event = casinoSession.interface.parseLog(receipt.logs[0]);
        console.log(`      🃏 River Dealt: ${event.args.communityCards}`);

        await sleep(2000);

        // ==========================================
        // PHASE 3: SHOWDOWN
        // ==========================================
        console.log("\n🏆 [PHASE 3] Showdown");
        console.log("   -> [RUST CMD 3] Evaluating Winner...");
        tx = await casinoSession.resolveHand(txConfig);
        receipt = await tx.wait();
        event = casinoSession.interface.parseLog(receipt.logs[0]);
        
        console.log(`      🎉 Winner ID: ${event.args.winnerId} (0 = You, 1 = CPU1, 2 = CPU2)`);
        console.log(`      💰 Payout: ${ethers.formatUnits(event.args.payout, 18)} CHIP`);

        await sleep(2000);

        // ==========================================
        // PHASE 4: CASH OUT (USING MAIN WALLET)
        // ==========================================
        console.log("\n💸 [PHASE 4] Cashing Out");
        
        // Check final table balance
        let finalBalance = await casinoMain.tableBalances(mainWallet.address);
        console.log(`   -> Final Table Balance: ${ethers.formatUnits(finalBalance, 18)} CHIP`);
        
        console.log("   -> Withdrawing to Main Wallet...");
        // Must use casinoMain. Session keys are forbidden from withdrawing!
        await (await casinoMain.withdraw(finalBalance, txConfig)).wait();

        let walletBalance = await chipToken.balanceOf(mainWallet.address);
        console.log(`   ✅ Success! Final Wallet Balance: ${ethers.formatUnits(walletBalance, 18)} CHIP`);
        
        console.log("\n🏁 TEST SUITE PASSED PERFECTLY!");

    } catch (error) {
        console.error("\n❌ TEST FAILED:");
        if (error.reason) console.error(`Reason: ${error.reason}`);
        else console.error(error);
    }
}

main();