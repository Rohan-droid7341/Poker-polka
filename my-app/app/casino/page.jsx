"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useWeb3ModalAccount, useWeb3ModalProvider } from '@web3modal/ethers/react';
import { useRouter } from "next/navigation"; // 1. IMPORT ROUTER
import { CHIP_TOKEN_ADDRESS, CHIP_ABI } from "@/utils/constants";
import CardLoader from "@/components/ui/CardLoader"; // 2. IMPORT LOADER

export default function CasinoPage() {
  const router = useRouter(); // Initialize router
  const { address, isConnected } = useWeb3ModalAccount();
  const { walletProvider } = useWeb3ModalProvider();
  
  const [isMinting, setIsMinting] = useState(false);
  const [chipBalance, setChipBalance] = useState("0");
  const [isLoadingGame, setIsLoadingGame] = useState(false); // 3. ADD LOADING STATE

  // Fetch real balance on load
  const fetchBalance = async () => {
    if (isConnected && walletProvider && address) {
      try {
        const provider = new ethers.BrowserProvider(walletProvider);
        const chipToken = new ethers.Contract(CHIP_TOKEN_ADDRESS, CHIP_ABI, provider);
        const balance = await chipToken.balanceOf(address);
        setChipBalance(parseFloat(ethers.formatUnits(balance, 18)).toLocaleString(undefined, { maximumFractionDigits: 0 }));
      } catch (error) {
        console.error("Failed to fetch balance", error);
      }
    } else {
      setChipBalance("0");
    }
  };

  useEffect(() => { fetchBalance(); }, [isConnected, walletProvider, address]);

  // The Smart Contract Faucet Execution
  const handleMint = async () => {
    if (!isConnected) return alert("Please connect your wallet first!");
    setIsMinting(true);

    try {
      const provider = new ethers.BrowserProvider(walletProvider);
      const signer = await provider.getSigner();
      const chipToken = new ethers.Contract(CHIP_TOKEN_ADDRESS, CHIP_ABI, signer);

      const tx = await chipToken.mintFaucet();
      await tx.wait();

      alert("🎉 Success! 1,000 CHIPS have been added to your wallet.");
      fetchBalance(); 
      
    } catch (error) {
      console.error("Mint failed:", error);
      alert("Transaction failed. Check console for details.");
    }
    
    setIsMinting(false);
  };

  const handleToTables = () => {
    setIsLoadingGame(true); // Show the animation
    setTimeout(() => {
      router.push("/play"); // Route to the table after 2.5 seconds
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#4a0e0e_0%,_#1a0505_100%)] flex flex-col font-sans text-white relative">
      
      {/* 5. RENDER LOADER OVERLAY IF ACTIVE */}
      {isLoadingGame && <CardLoader />}

      {/* Back & Wallet Buttons */}
      <div className="absolute top-6 left-6 z-20">
        <Link href="/" className="px-6 py-2 bg-black/50 border border-white/20 rounded-full hover:bg-black/80 transition-colors font-bold text-sm tracking-widest backdrop-blur-md">
          ← BACK
        </Link>
      </div>
      <div className="absolute top-6 right-6 z-20">
        <w3m-button balance="hide" />
      </div>

      <main className="flex-grow flex flex-col items-center justify-center p-6 relative">
        
        {/* Header */}
        <div className="text-center mb-8 z-10 mt-12">
          <h1 
            className="text-5xl md:text-7xl font-black text-yellow-500 drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] tracking-widest mb-4" 
            style={{ WebkitTextStroke: '2px #78350f' }}
          >
            THE CAGE
          </h1>
          <p className="text-yellow-200/60 text-lg uppercase tracking-widest font-bold">
            VIP Testnet Faucet
          </p>
        </div>

        {/* Main Casino Faucet Box */}
        <div className="bg-black/80 border-[3px] border-yellow-600/50 rounded-[2rem] p-8 max-w-md w-full shadow-[0_0_80px_rgba(180,83,9,0.3)] backdrop-blur-xl z-10">
          
          {/* Current Balance */}
          <div className="bg-gradient-to-b from-gray-800 to-gray-950 border-2 border-gray-700 rounded-2xl p-5 mb-8 flex items-center justify-between shadow-inner">
            <span className="text-gray-400 font-bold uppercase tracking-widest text-sm">Your Balance</span>
            <div className="flex items-center gap-3">
              <span className="text-3xl">🪙</span>
              <span className="text-4xl font-black text-white">{chipBalance}</span>
            </div>
          </div>

          {/* Faucet Info */}
          <div className="text-center mb-8 bg-yellow-900/20 border border-yellow-500/30 p-6 rounded-2xl">
            <div className="text-5xl mb-4">🎁</div>
            <h3 className="text-xl font-bold text-yellow-500 mb-2">Claim Free Chips</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Need chips to hit the tables? Mint 1,000 free testnet CHIP tokens instantly. No deposit required.
            </p>
          </div>

          {/* Mint Button */}
          <button 
            onClick={handleMint}
            disabled={isMinting || !isConnected}
            className="w-full py-5 bg-gradient-to-b from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 active:translate-y-1 text-black font-black text-2xl tracking-widest rounded-2xl transition-all disabled:opacity-50 disabled:active:translate-y-0 shadow-[0_5px_20px_rgba(202,138,4,0.4)] border-2 border-yellow-200"
          >
            {isMinting ? "MINTING..." : "CLAIM 1,000 CHIPS"}
          </button>
        </div>

        {/* Jump to Game Button (Now a button instead of a Link) */}
        <div className="mt-12 z-10">
          <button 
            onClick={handleToTables} 
            className="group px-12 py-5 bg-gradient-to-b from-green-500 to-green-700 border-2 border-black rounded-full shadow-[0_10px_30px_rgba(22,163,74,0.4)] hover:from-green-400 hover:to-green-600 transition-all active:translate-y-2 active:shadow-none flex items-center gap-4"
          >
            <span className="text-white font-black text-2xl tracking-widest drop-shadow-md">TO THE TABLES</span>
            <span className="text-3xl group-hover:translate-x-2 transition-transform drop-shadow-md">→</span>
          </button>
        </div>

      </main>
    </div>
  );
}