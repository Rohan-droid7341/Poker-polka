"use client";

import { createWeb3Modal, defaultConfig } from '@web3modal/ethers/react';

// 1. Get projectId at https://cloud.walletconnect.com
const projectId = 'YOUR_WALLETCONNECT_PROJECT_ID'; 

const westendAssetHub = {
  chainId: 420420417, 
  name: 'PolkaDotAsset Hub',
  currency: 'PAS',
  explorerUrl: 'https://blockscout-testnet.polkadot.io',
  rpcUrl: 'https://eth-rpc-testnet.polkadot.io'
};

// 3. Create a metadata object
const metadata = {
  name: 'PolkaPoker',
  description: 'Bare-Metal Rust Poker Engine',
  url: 'http://localhost:3000/', // origin must match your domain & subdomain
  icons: ['https://avatars.mywebsite.com/']
};

// 4. Create Ethers config
const ethersConfig = defaultConfig({
  metadata,
  enableEIP6963: true, // true by default
  enableInjected: true, // true by default
  enableCoinbase: true, // true by default
});

// 5. Create a Web3Modal instance
createWeb3Modal({
  ethersConfig,
  chains: [westendAssetHub],
  projectId,
  enableAnalytics: true, // Optional
  themeMode: 'dark',
  themeVariables: {
    '--w3m-accent': '#06b6d4', // Tailwind cyan-500
  }
});

export function Web3ModalProvider({ children }) {
  return children;
}