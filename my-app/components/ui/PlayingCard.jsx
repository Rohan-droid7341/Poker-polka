"use client";
import { motion } from 'framer-motion';

export default function PlayingCard({ card, index = 0, faceDown = false }) {
  // The "Dealer" starting position (flying from the top center)
  const initialAnim = { opacity: 0, y: -200, scale: 0.2, rotateY: 180 };

  if (faceDown || !card) {
    return (
      <motion.div 
        initial={initialAnim}
        animate={{ opacity: 1, y: 0, scale: 1, rotateY: 180 }}
        transition={{ delay: index * 0.15, type: "spring", stiffness: 200, damping: 20 }}
        className="w-16 h-24 md:w-24 md:h-36 rounded-xl border-2 border-cyan-500/40 bg-[linear-gradient(135deg,#0f172a_25%,#1e293b_25%,#1e293b_50%,#0f172a_50%,#0f172a_75%,#1e293b_75%,#1e293b_100%)] bg-[length:20px_20px] shadow-[0_0_20px_rgba(6,182,212,0.3)]"
      />
    );
  }

  return (
    <motion.div 
      initial={initialAnim}
      animate={{ opacity: 1, y: 0, scale: 1, rotateY: 0 }}
      whileHover={{ y: -10, scale: 1.05, boxShadow: "0px 0px 30px rgba(6, 182, 212, 0.6)" }}
      transition={{ delay: index * 0.15, type: "spring", stiffness: 200, damping: 20 }}
      className="w-16 h-24 md:w-24 md:h-36 bg-gradient-to-br from-white to-gray-200 rounded-xl shadow-2xl flex flex-col justify-between p-2 select-none border border-gray-300"
    >
      <div className={`text-xl md:text-2xl font-black leading-none ${card.color}`}>
        {card.rank}
      </div>
      <div className={`text-4xl md:text-5xl self-center ${card.color} drop-shadow-md`}>
        {card.suit}
      </div>
      <div className={`text-xl md:text-2xl font-black leading-none self-end rotate-180 ${card.color}`}>
        {card.rank}
      </div>
    </motion.div>
  );
}