import { Inter } from "next/font/google";
import "./globals.css";
import { Web3ModalProvider } from "@/context/Web3Provider";
import TopNav from "@/components/layout/TopNav";
const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "PolkaPoker | Web3 Casino",
  description: "Powered by Polkadot & Pallet-Revive",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        
        <Web3ModalProvider>
          
          {children}
        </Web3ModalProvider>
      </body>
    </html>
  );
}