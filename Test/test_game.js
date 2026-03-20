const { ethers } = require("ethers");

// --- YOUR CONFIGURATION ---
const RPC_URL = "https://eth-rpc-testnet.polkadot.io";
const PRIVATE_KEY = "53603b04d8fe635f7d8e2666e09a8cdfdd8e26f85638f31c53d2e967bda417ab"; // KEEP THIS SECRET
const CHIP_ADDRESS = "0x84cBf68a7BfDeb13CEAbB546c44f82054C6B2F1c";
const CASINO_ADDRESS = "0xE70C1B043D2bA0D9c2b59119f6AD5D46e8523F53";

const chipAbi = [
    "function mintFaucet() external",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function balanceOf(address account) external view returns (uint256)"
];

const casinoAbi = [
    "function deposit(uint256 amount) external",
    "function withdraw(uint256 amount) external",
    "function createSession(address tempKey, uint256 allowance, uint256 duration) external",
    "function tableBalances(address) external view returns (uint256)",
    "function startHand(uint256 ante) external",
    "function playTurn(uint8 action, uint256 betAmount) external",
    "function resolveHand() external",
    "event HandStarted(address indexed player, bytes userCards)",
    "event TurnPlayed(address indexed player, uint256 potSize, bytes communityCards)",
    "event ShowdownResolved(address indexed player, uint8 winnerId, uint256 payout)"
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function main() {
    console.log("🚀 Starting Full Integration Test Suite...\n");

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const mainWallet = new ethers.Wallet(PRIVATE_KEY, provider);
    
    const sessionWallet = ethers.Wallet.createRandom().connect(provider);
    console.log(`🔑 Generated Session Key: ${sessionWallet.address}`);

    const chipToken = new ethers.Contract(CHIP_ADDRESS, chipAbi, mainWallet);
    const casinoMain = new ethers.Contract(CASINO_ADDRESS, casinoAbi, mainWallet);
    const casinoSession = new ethers.Contract(CASINO_ADDRESS, casinoAbi, sessionWallet);

    const depositAmount = ethers.parseUnits("500", 18);
    const sessionAllowance = ethers.parseUnits("200", 18);
    const ante = ethers.parseUnits("10", 18);
    
    // 🔥 THE SCARY BET: We will bet 100 to scare the Rust AI
    const scaryBet = ethers.parseUnits("100", 18); 

    const feeData = await provider.getFeeData();
    const txConfig = { 
        gasLimit: 800000, 
        type: 0, 
        gasPrice: feeData.gasPrice || ethers.parseUnits("20", "gwei") 
    };

    try {
        // ==========================================
        // PHASE 1: BANKING & SETUP
        // ==========================================
        console.log("🏦 [PHASE 1] Banking & Session Setup");
        console.log("   -> Funding Session Key with native gas...");
        await (await mainWallet.sendTransaction({ to: sessionWallet.address, value: ethers.parseEther("3"), ...txConfig })).wait();
        
        console.log("   -> Minting CHIP & Approving Casino...");
        await (await chipToken.mintFaucet(txConfig)).wait();
        await (await chipToken.approve(CASINO_ADDRESS, depositAmount, txConfig)).wait();

        console.log("   -> Depositing 500 CHIP to the table...");
        await (await casinoMain.deposit(depositAmount, txConfig)).wait();

        console.log("   -> Creating 1-Hour Session Key...");
        await (await casinoMain.createSession(sessionWallet.address, sessionAllowance, 3600, txConfig)).wait();
        
        await sleep(2000);

        // ==========================================
        // PHASE 2: GAMEPLAY (TESTING THE FOLD LOGIC)
        // ==========================================
        console.log("\n🎮 [PHASE 2] Gameplay Loop (Testing Rust AI Folds)");
        
        console.log("   -> [RUST CMD 1] Starting Hand (Ante: 10)...");
        let tx = await casinoSession.startHand(ante, txConfig);
        let receipt = await tx.wait();
        let event = casinoSession.interface.parseLog(receipt.logs[0]);
        console.log(`      🎴 Dealt Hole Cards: ${event.args.userCards}`);

        await sleep(2000);

        // Make an aggressively large bet to scare the AI!
        console.log("   -> [RUST CMD 2] Betting 100 CHIP to scare the CPUs...");
        tx = await casinoSession.playTurn(1, scaryBet, txConfig); 
        receipt = await tx.wait();
        
        // Loop through logs to see if someone folded
        let isHandOver = false;
        
        for (const log of receipt.logs) {
            try {
                const parsed = casinoSession.interface.parseLog(log);
                
                if (parsed.name === "TurnPlayed") {
                    let newPot = Number(ethers.formatUnits(parsed.args.potSize, 18));
                    console.log(`      🃏 Flop Dealt: ${parsed.args.communityCards}`);
                    
                    // MATH CHECK:
                    // Ante pot was 30. You bet 100.
                    // If CPU1 calls, +100. If CPU2 calls, +100.
                    // If pot == 330 -> Both Called.
                    // If pot == 230 -> One Folded, One Called.
                    console.log(`      🤖 New Pot Size: ${newPot} CHIP`);
                    if (newPot === 230) console.log("      ⚠️ NOTE: ONE CPU FOLDED! (Pot is missing 100 CHIP)");
                    if (newPot === 330) console.log("      🦾 NOTE: BOTH CPUS CALLED (They have good hands!)");
                }
                
                if (parsed.name === "ShowdownResolved") {
                    console.log(`      🏃💨 BOTH CPUS FOLDED! Game ended early!`);
                    console.log(`      💰 Payout: ${ethers.formatUnits(parsed.args.payout, 18)} CHIP`);
                    isHandOver = true;
                }
            } catch (e) {}
        }

        await sleep(2000);

        // Only play Turn and River if the hand didn't end from folds!
        if (!isHandOver) {
            console.log("   -> [RUST CMD 3] Checking (Dealing Turn)...");
            tx = await casinoSession.playTurn(1, 0, txConfig); 
            receipt = await tx.wait();
            event = casinoSession.interface.parseLog(receipt.logs.find(l => {
                try { return casinoSession.interface.parseLog(l).name === "TurnPlayed"; } catch(e) { return false; }
            }));
            console.log(`      🃏 Turn Dealt: ${event.args.communityCards}`);
            await sleep(2000);

            console.log("   -> [RUST CMD 4] Checking (Dealing River)...");
            tx = await casinoSession.playTurn(1, 0, txConfig); 
            receipt = await tx.wait();
            event = casinoSession.interface.parseLog(receipt.logs.find(l => {
                try { return casinoSession.interface.parseLog(l).name === "TurnPlayed"; } catch(e) { return false; }
            }));
            console.log(`      🃏 River Dealt: ${event.args.communityCards}`);
            await sleep(2000);

            console.log("\n🏆 [PHASE 3] Showdown");
            console.log("   -> [RUST CMD 5] Evaluating Winner...");
            tx = await casinoSession.resolveHand(txConfig);
            receipt = await tx.wait();
            
            // Find the Showdown event safely
            let showdownEvent;
            for(let l of receipt.logs) {
                try { 
                    let p = casinoSession.interface.parseLog(l);
                    if(p.name === "ShowdownResolved") showdownEvent = p;
                } catch(e) {}
            }
            
            console.log(`      🎉 Winner ID: ${showdownEvent.args.winnerId} (0 = You, 1 = CPU1, 2 = CPU2)`);
            console.log(`      💰 Payout: ${ethers.formatUnits(showdownEvent.args.payout, 18)} CHIP`);
            await sleep(2000);
        }

        // ==========================================
        // PHASE 4: CASH OUT (USING MAIN WALLET)
        // ==========================================
        console.log("\n💸 [PHASE 4] Cashing Out");
        let finalBalance = await casinoMain.tableBalances(mainWallet.address);
        console.log(`   -> Final Table Balance: ${ethers.formatUnits(finalBalance, 18)} CHIP`);
        
        console.log("   -> Withdrawing to Main Wallet...");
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