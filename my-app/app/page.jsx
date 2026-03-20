"use client";
import Link from "next/link";
import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useWeb3ModalAccount, useWeb3ModalProvider } from '@web3modal/ethers/react';
import { useRouter } from "next/navigation"; // 1. IMPORT ROUTER
import { CHIP_TOKEN_ADDRESS, CHIP_ABI } from "@/utils/constants";
import CardLoader from "@/components/ui/CardLoader"; // 2. IMPORT LOADER

export default function MainMenu() {
  const router = useRouter(); // Initialize router
  const { address, isConnected } = useWeb3ModalAccount();
  const { walletProvider } = useWeb3ModalProvider();
  
  const [chipBalance, setChipBalance] = useState("0");
  const [isLoadingGame, setIsLoadingGame] = useState(false); // 3. ADD STATE

  useEffect(() => {
    const fetchBalance = async () => {
      if (isConnected && walletProvider && address) {
        try {
          const provider = new ethers.BrowserProvider(walletProvider);
          const chipToken = new ethers.Contract(CHIP_TOKEN_ADDRESS, CHIP_ABI, provider);
          const balance = await chipToken.balanceOf(address);
          const formatted = parseFloat(ethers.formatUnits(balance, 18)).toLocaleString(undefined, { maximumFractionDigits: 0 });
          setChipBalance(formatted);
        } catch (error) {
          console.error("Error fetching balance:", error);
        }
      } else {
        setChipBalance("0");
      }
    };
    fetchBalance();
  }, [isConnected, walletProvider, address]);

  const handlePlay = () => {
    setIsLoadingGame(true); // Show the animation
    setTimeout(() => {
      router.push("/play"); // Route to the table after 2.5 seconds
    }, 2500);
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] flex flex-col items-center justify-center font-sans relative overflow-hidden">
      
      {/* 5. RENDER LOADER OVERLAY IF ACTIVE */}
      {isLoadingGame && <CardLoader />}

      {/* Top Right Controls (Wallet & Balance) */}
      <div className="absolute top-6 right-6 flex flex-col items-end gap-3 z-20">
        <w3m-button balance="hide" />
        
        {isConnected && (
          <div className="bg-black/60 border border-white/10 rounded-xl px-5 py-2 flex items-center space-x-3 shadow-2xl backdrop-blur-sm">
            <span className="text-2xl drop-shadow-md">🪙</span>
            <div className="flex flex-col text-right">
              <span className="text-green-400 text-[10px] font-bold uppercase tracking-widest mb-0.5">My Chips</span>
              <span className="text-white font-black text-xl leading-none">{chipBalance}</span>
            </div>
          </div>
        )}
      </div>

      {/* Title Section */}
      <div className="flex flex-col items-center mb-10 select-none z-10 mt-12">
        <div className="text-4xl md:text-6xl font-black tracking-wide text-white drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] mb-1 flex items-center gap-3">
          <span>24/<span className="text-blue-500">7</span> FREE</span>
        </div>
        <div className="text-7xl md:text-[9rem] font-black tracking-tighter text-red-600 drop-shadow-[0_8px_8px_rgba(0,0,0,0.8)]" style={{ WebkitTextStroke: '3px black' }}>
          POKER
        </div>
      </div>

      {/* Center Icon */}
      <div className="relative w-32 h-32 mb-14 drop-shadow-[0_15px_15px_rgba(0,0,0,0.6)] z-10">
        <div className="absolute inset-0 bg-red-600 rounded-3xl rotate-12 border-[5px] border-black shadow-inner"></div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-20 h-20 bg-blue-600 rounded-full border-[5px] border-white flex items-center justify-center border-dashed">
            <div className="w-10 h-10 bg-white rounded-full shadow-inner"></div>
          </div>
        </div>
        <div className="absolute top-1/2 -left-3 -translate-y-1/2 -rotate-90 bg-black text-white text-[10px] font-bold px-1.5 py-0.5 rounded border border-white/20">
          24/7
        </div>
      </div>

      {/* Glossy Black Buttons */}
      <div className="flex flex-col sm:flex-row gap-6 z-10">
        
        <button 
          onClick={handlePlay}
          className="px-10 py-3 bg-gradient-to-b from-gray-700 via-gray-900 to-black border-2 border-black rounded-2xl shadow-[0_8px_20px_rgba(0,0,0,0.6)] hover:from-gray-600 hover:to-gray-800 transition-all active:translate-y-2 active:shadow-none flex items-center justify-center gap-3 w-48"
        >
          <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[14px] border-l-white border-b-[8px] border-b-transparent drop-shadow-md"></div>
          <span className="text-white font-bold text-2xl tracking-widest drop-shadow-md">PLAY</span>
        </button>

        <Link 
          href="/casino" 
          className="px-10 py-3 bg-gradient-to-b from-gray-700 via-gray-900 to-black border-2 border-black rounded-2xl shadow-[0_8px_20px_rgba(0,0,0,0.6)] hover:from-gray-600 hover:to-gray-800 transition-all active:translate-y-2 active:shadow-none flex items-center justify-center gap-3 w-48"
        >
          <span className="text-white font-black text-3xl leading-none drop-shadow-md pb-1">+</span>
          <span className="text-white font-bold text-2xl tracking-widest drop-shadow-md">CASINO</span>
        </Link>
      </div>
      
      <div className="absolute inset-0 opacity-10 mix-blend-overlay pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>
    </div>
  );
}