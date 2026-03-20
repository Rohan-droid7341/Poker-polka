"use client";

import { useState } from 'react';
import { ethers } from 'ethers';
import { CASINO_ADDRESS, CASINO_ABI } from '../utils/constants';

export function usePokerEngine(sessionWallet) {
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [gameState, setGameState] = useState({
    isActive: false,
    potSize: "0",
    holeCards: "0x",
    cpu1Cards: "0x", 
    cpu2Cards: "0x",
    communityCards: "0x",
    winnerId: null,
    payout: "0"
  });

  const getCasino = () => new ethers.Contract(CASINO_ADDRESS, CASINO_ABI, sessionWallet);
  const txConfig = { gasLimit: 800000, type: 0 }; 

  const startHand = async (anteAmount) => {
    if (!sessionWallet) return;
    setIsProcessing(true);
    
    setGameState(prev => ({ ...prev, winnerId: null, communityCards: "0x", cpu1Cards: "0x", cpu2Cards: "0x" })); 

    try {
      const casino = getCasino();
      const feeData = await sessionWallet.provider.getFeeData();
      const gasPrice = feeData.gasPrice || ethers.parseUnits("20", "gwei");

      const tx = await casino.startHand(ethers.parseUnits(anteAmount.toString(), 18), { ...txConfig, gasPrice });
      const receipt = await tx.wait();
      
      // Loop safely to find the HandStarted event
      for (const log of receipt.logs) {
        try {
          const parsed = casino.interface.parseLog(log);
          if (parsed && parsed.name === "HandStarted") {
            setGameState(prev => ({
              ...prev,
              isActive: true,
              holeCards: parsed.args.userCards,
              potSize: (anteAmount * 3).toString() 
            }));
          }
        } catch(e) {}
      }

    } catch (error) {
      console.error("Failed to start hand:", error);
    }
    setIsProcessing(false);
  };

  const playTurn = async (action, betAmount) => {
    if (!sessionWallet) return null;
    setIsProcessing(true);
    
    let cpuActions = { cpu1: null, cpu2: null }; // We will return this to the UI!

    try {
      const casino = getCasino();
      const feeData = await sessionWallet.provider.getFeeData();
      
      const tx = await casino.playTurn(
        action, 
        ethers.parseUnits(betAmount.toString(), 18), 
        { ...txConfig, gasPrice: feeData.gasPrice || ethers.parseUnits("20", "gwei") }
      );
      const receipt = await tx.wait();
      
      for (const log of receipt.logs) {
        try {
          const parsed = casino.interface.parseLog(log);
          if (!parsed) continue;
          
          // 1. CATCH CPU ACTIONS
          if (parsed.name === "CpuAction") {
            const cpuId = parsed.args.cpuId.toString();
            const cpuActionType = parsed.args.action.toString(); // 0 = Fold, 1 = Call
            const amt = ethers.formatUnits(parsed.args.betAmount, 18);

            if (cpuId === "1") {
              cpuActions.cpu1 = cpuActionType === "0" ? "FOLDED" : `MATCHED $${amt}`;
            } else if (cpuId === "2") {
              cpuActions.cpu2 = cpuActionType === "0" ? "FOLDED" : `MATCHED $${amt}`;
            }
          } 
          
          // 2. CATCH EARLY WIN / FOLD OUTCOME
          else if (parsed.name === "ShowdownResolved") {
            setGameState(prev => ({
              ...prev,
              isActive: false,
              // dynamically set winnerId (3 if you fold, 0 if both CPUs fold early!)
              winnerId: parsed.args.winnerId.toString(), 
              payout: ethers.formatUnits(parsed.args.payout, 18)
            }));
          } 
          
          // 3. CATCH STANDARD TURN PROGRESSION
          else if (parsed.name === "TurnPlayed") {
            setGameState(prev => ({
              ...prev,
              potSize: ethers.formatUnits(parsed.args.potSize, 18),
              communityCards: parsed.args.communityCards
            }));
          }
        } catch (e) { /* ignore irrelevant logs */ }
      }

    } catch (error) {
      console.error("Failed to play turn:", error);
    }
    setIsProcessing(false);
    
    // Return the exact actions the CPUs took so the UI can display them!
    return cpuActions; 
  };

  const resolveHand = async () => {
    if (!sessionWallet) return;
    setIsProcessing(true);

    try {
      const casino = getCasino();
      const feeData = await sessionWallet.provider.getFeeData();
      
      const gameData = await casino.activeGames(sessionWallet.address);
      const cpu1Hole = gameData[4]; // Index 4 is cpu1Cards
      const cpu2Hole = gameData[5]; // Index 5 is cpu2Cards
      
      const tx = await casino.resolveHand({ ...txConfig, gasPrice: feeData.gasPrice || ethers.parseUnits("20", "gwei") });
      const receipt = await tx.wait();
      
      let showdownEvent;
      for (const log of receipt.logs) {
        try {
          const parsed = casino.interface.parseLog(log);
          if (parsed && parsed.name === "ShowdownResolved") {
            showdownEvent = parsed.args;
          }
        } catch(e) {}
      }
      
      if (showdownEvent) {
        setGameState(prev => ({
          ...prev,
          isActive: false,
          cpu1Cards: cpu1Hole || "0x", 
          cpu2Cards: cpu2Hole || "0x", 
          winnerId: showdownEvent.winnerId.toString(),
          payout: ethers.formatUnits(showdownEvent.payout, 18)
        }));
      }

    } catch (error) {
      console.error("Failed to resolve hand:", error);
    }
    setIsProcessing(false);
  };

  return { 
    gameState, 
    isProcessing, 
    startHand, 
    playTurn, 
    resolveHand 
  };
}