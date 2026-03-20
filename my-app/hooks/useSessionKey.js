"use client";

import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3ModalProvider, useWeb3ModalAccount } from '@web3modal/ethers/react';
import { CASINO_ADDRESS, CASINO_ABI, CHIP_TOKEN_ADDRESS, CHIP_ABI } from '../utils/constants';

export function useSessionKey() {
  const { address, isConnected } = useWeb3ModalAccount();
  const { walletProvider } = useWeb3ModalProvider();
  
  const [setupStep, setSetupStep] = useState("");
  const [sessionWallet, setSessionWallet] = useState(null);
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // 1. On load, check if we already have a hidden wallet saved
  useEffect(() => {
    // Next.js Safety Check
    if (typeof window !== 'undefined') {
      const savedKey = localStorage.getItem('polkapoker_session_key');
      if (savedKey) {
        // Connect it to the Polkadot Testnet RPC
        const rpcProvider = new ethers.JsonRpcProvider('https://eth-rpc-testnet.polkadot.io');
        const wallet = new ethers.Wallet(savedKey, rpcProvider);
        setSessionWallet(wallet);
      }
    }
  }, []);

  // 2. The Setup Function (Runs ONCE when they join the table)
  const authorizeSession = async () => {
    if (!isConnected) return alert("Connect your main wallet first!");
    setIsAuthorizing(true);

    try {
      // Connect to the user's MetaMask/AppKit wallet
      const browserProvider = new ethers.BrowserProvider(walletProvider);
      const signer = await browserProvider.getSigner();

      // Create a brand new random wallet for the background
      const tempWallet = ethers.Wallet.createRandom();
      localStorage.setItem('polkapoker_session_key', tempWallet.privateKey);

      // Connect to contracts using the MAIN wallet
      const chipToken = new ethers.Contract(CHIP_TOKEN_ADDRESS, CHIP_ABI, signer);
      const casino = new ethers.Contract(CASINO_ADDRESS, CASINO_ABI, signer);

      setSetupStep("Step 1/4: Approving Chips...");
      let tx = await chipToken.approve(CASINO_ADDRESS, ethers.parseUnits("500", 18));
      await tx.wait();

      setSetupStep("Step 2/4: Depositing to Table...");
      tx = await casino.deposit(ethers.parseUnits("500", 18));
      await tx.wait();

      setSetupStep("Step 3/4: Securing Session Key...");
      tx = await casino.createSession(tempWallet.address, ethers.parseUnits("500", 18), 86400);
      await tx.wait();

      setSetupStep("Step 4/4: Funding Gasless Gameplay...");
      // FIXED: Lowered to 0.1 to prevent "insufficient funds" crashes
      tx = await signer.sendTransaction({ to: tempWallet.address, value: ethers.parseEther("0.1") });
      await tx.wait();

      // Hook up the new session wallet to the network
      const rpcProvider = new ethers.JsonRpcProvider('https://eth-rpc-testnet.polkadot.io');
      setSessionWallet(new ethers.Wallet(tempWallet.privateKey, rpcProvider));
      
      setSetupStep("Ready to Play!");
      console.log("✅ Session Key Fully Authorized!");

    } catch (error) {
      console.error("Session authorization failed:", error);
      alert("Failed to authorize session. Check console.");
    }
    
    setIsAuthorizing(false);
  };

  const clearSession = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('polkapoker_session_key');
    }
    setSessionWallet(null);
  };

  // FIXED: Added setupStep to the return object so the UI can use it!
  return { sessionWallet, authorizeSession, isAuthorizing, clearSession, setupStep };
}