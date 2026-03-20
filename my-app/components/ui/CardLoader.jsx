"use client";
import { motion } from "framer-motion";

export default function CardLoader() {
  const numCards = 8; // The number of cards in the flower

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] backdrop-blur-xl">
      
      <div className="absolute inset-0 opacity-10 mix-blend-overlay pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>

      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 6, ease: "linear" }}
        className="relative w-40 h-40 flex items-center justify-center z-10"
      >
        {Array.from({ length: numCards }).map((_, i) => {
          const rotationAngle = (360 / numCards) * i;
          
          return (
            <motion.div
              key={i}
              className="absolute inset-0 flex items-center justify-center"
              initial={{ rotate: 0 }}
              animate={{ rotate: rotationAngle }}
              transition={{ duration: 1, type: "spring", bounce: 0.5 }}
            >
              {/* The Card Back */}
              <motion.div
                initial={{ y: 0, scale: 0, opacity: 0 }}
                animate={{ y: -80, scale: 1, opacity: 1 }}
                transition={{ 
                  duration: 0.8, 
                  type: "spring", 
                  bounce: 0.5,
                  delay: i * 0.1 // Staggers the cards flying out
                }}
                className="w-14 h-20 rounded-xl border-2 border-[#e6007a]/40 bg-white flex items-center justify-center shadow-[0_0_30px_rgba(230,0,122,0.3)] ring-1 ring-white/10 overflow-hidden"
              >
                
                <img 
                  src="/custom-logo.png" 
                  alt="Card Logo" 
                  className="w-10 h-10 object-contain drop-shadow-md"
                />

              </motion.div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* The Pulsing Text */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
        className="mt-20 flex flex-col items-center z-10"
      >
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white font-black tracking-[0.4em] uppercase animate-pulse drop-shadow-[0_0_15px_rgba(230,0,122,0.6)]">
          Shuffling the deck
        </span>
        <div className="flex space-x-1.5 mt-2.5">
          <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
          <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_8px_rgba(230,0,122,0.8)]" />
          <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 bg-white rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
        </div>
      </motion.div>
      
    </div>
  );
}