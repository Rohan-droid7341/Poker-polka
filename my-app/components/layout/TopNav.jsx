"use client";

import Link from "next/link";
import { useWeb3ModalAccount } from '@web3modal/ethers/react';

export default function TopNav() {
  const { isConnected } = useWeb3ModalAccount();

  return (
    <nav className="flex items-center justify-between px-8 py-6 border-b border-gray-800/50 bg-black/20 backdrop-blur-md">
      <Link href="/" className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
        PolkaPoker
      </Link>
      
      <div className="flex items-center space-x-4">
        {/* AppKit's native connect button component */}
        <w3m-button balance="hide" />
      </div>
    </nav>
  );
}