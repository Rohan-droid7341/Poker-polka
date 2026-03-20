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
  const txConfig = { gasLimit: 500000, type: 0 }; 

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
      
      const event = casino.interface.parseLog(receipt.logs[0]);
      
      setGameState(prev => ({
        ...prev,
        isActive: true,
        holeCards: event.args.userCards,
        potSize: (anteAmount * 3).toString() 
      }));

    } catch (error) {
      console.error("Failed to start hand:", error);
    }
    setIsProcessing(false);
  };

  const playTurn = async (action, betAmount) => {
    if (!sessionWallet) return;
    setIsProcessing(true);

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
          
          if (parsed.name === "ShowdownResolved") {
            setGameState(prev => ({
              ...prev,
              isActive: false,
              winnerId: "3", // House wins on fold
              payout: "0"
            }));
          } else if (parsed.name === "TurnPlayed") {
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
      
      const event = casino.interface.parseLog(receipt.logs[0]);
      
      setGameState(prev => ({
        ...prev,
        isActive: false,
        cpu1Cards: cpu1Hole || "0x", // Save to state for UI reveal!
        cpu2Cards: cpu2Hole || "0x", // Save to state for UI reveal!
        winnerId: event.args.winnerId.toString(),
        payout: ethers.formatUnits(event.args.payout, 18)
      }));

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