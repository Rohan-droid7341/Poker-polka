"use client";

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSessionKey } from '@/hooks/useSessionKey';
import { usePokerEngine } from '@/hooks/usePokerEngine';
import { parseHexCards } from '@/utils/deckHelpers';
import SessionModal from '@/components/ui/SessionModal';
import Link from 'next/link';

// --- SUB-COMPONENTS FOR CLASSIC UI ---

// 1. The Classic Playing Card
const ClassicCard = ({ card, index = 0, faceDown = false, isHoleCard = false }) => {
  const dealAnim = {
    initial: { opacity: 0, y: -400, x: 0, scale: 0.5, rotateZ: 180 },
    animate: { opacity: 1, y: 0, x: 0, scale: 1, rotateZ: isHoleCard ? (index === 0 ? -10 : 10) : 0 },
  };

  if (faceDown || !card) {
    return (
      <motion.div 
        initial={dealAnim.initial} animate={dealAnim.animate} transition={{ delay: index * 0.1, type: "spring", damping: 15 }}
        className="w-16 h-24 md:w-20 md:h-28 rounded-lg border border-black/50 bg-blue-600 shadow-[2px_2px_5px_rgba(0,0,0,0.5)] overflow-hidden"
      >
        <div className="w-full h-full border-[3px] border-white/20 bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(255,255,255,0.1)_4px,rgba(255,255,255,0.1)_8px)]" />
      </motion.div>
    );
  }

  return (
    <motion.div 
      initial={dealAnim.initial} animate={dealAnim.animate} transition={{ delay: index * 0.1, type: "spring", damping: 15 }}
      className="w-16 h-24 md:w-20 md:h-28 bg-white rounded-lg shadow-[2px_2px_5px_rgba(0,0,0,0.5)] flex flex-col justify-between p-1 border border-gray-400 select-none"
    >
      <div className={`text-sm md:text-base font-bold leading-none ${card.color}`}>{card.rank}</div>
      <div className={`text-3xl md:text-4xl self-center ${card.color}`}>{card.suit}</div>
      <div className={`text-sm md:text-base font-bold leading-none self-end rotate-180 ${card.color}`}>{card.rank}</div>
    </motion.div>
  );
};

// 2. The Ribbon Player Pod
const PlayerPod = ({ name, balance, isTurn }) => (
  <div className="flex flex-col items-center mt-2 z-10">
    <div className={`bg-[#900] border-2 border-black text-white font-bold px-6 py-0.5 text-xs shadow-[0_4px_4px_rgba(0,0,0,0.6)] ${isTurn ? 'ring-2 ring-yellow-400 animate-pulse' : ''}`}>
      ${balance}
    </div>
    <div className="bg-[#ddd] border-2 border-t-0 border-black text-black font-bold px-4 w-[85%] text-center text-[10px] pb-0.5 shadow-[0_4px_4px_rgba(0,0,0,0.6)]">
      {name}
    </div>
  </div>
);

// 3. Chip Stack Visual
const ChipStack = () => (
  <div className="flex flex-col-reverse -space-y-2 -space-y-reverse items-center drop-shadow-lg">
    {[1, 2, 3].map((i) => (
      <div key={i} className="w-6 h-2 bg-blue-500 rounded-full border border-white flex items-center justify-center shadow-sm">
        <div className="w-4 h-1 bg-white/40 rounded-full" />
      </div>
    ))}
  </div>
);

// --- MAIN GAME BOARD ---

export default function GameBoard() {
  const { sessionWallet, authorizeSession, isAuthorizing } = useSessionKey();
  const { gameState, isProcessing, startHand, playTurn, resolveHand } = usePokerEngine(sessionWallet);
  const [flyingChips, setFlyingChips] = useState(false);

  // Parse all cards (including the new CPU cards)
  const myCards = parseHexCards(gameState.holeCards);
  const commCards = parseHexCards(gameState.communityCards);
  const cpu1Parsed = parseHexCards(gameState.cpu1Cards);
  const cpu2Parsed = parseHexCards(gameState.cpu2Cards);

  // Trigger flying chip animation when pot increases
  useEffect(() => {
    if (gameState.potSize > 0) {
      setFlyingChips(true);
      setTimeout(() => setFlyingChips(false), 600);
    }
  }, [gameState.potSize]);

  if (!sessionWallet) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] flex flex-col">
        <SessionModal authorizeSession={authorizeSession} isAuthorizing={isAuthorizing} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] flex flex-col font-sans relative overflow-hidden">
      
      {/* Top Controls */}
      <div className="absolute top-4 left-4 z-20">
        <Link href="/" className="w-12 h-12 bg-black border-2 border-white rounded-xl flex items-center justify-center hover:bg-gray-800 shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
          <span className="text-white text-2xl">🏠</span>
        </Link>
      </div>

      {/* --- THE FELT --- */}
      <main className="flex-grow flex items-center justify-center p-4 relative">
        
        {/* CPU 1 (Top Left) */}
        <div className="absolute top-1/4 left-10 md:left-32 flex flex-col items-center">
          <div className="flex -space-x-8 mb-2">
            {/* Logic to reveal cards at showdown */}
            {gameState.isActive || cpu1Parsed.length === 0 ? (
              <>
                <ClassicCard faceDown={true} index={0} isHoleCard={true} />
                <ClassicCard faceDown={true} index={1} isHoleCard={true} />
              </>
            ) : (
              cpu1Parsed.map((card, i) => <ClassicCard key={"cpu1"+i} card={card} index={i} isHoleCard={true} />)
            )}
            <div className="absolute -right-6 bottom-4"><ChipStack /></div>
          </div>
          <PlayerPod name="CPU 1" balance="990" />
        </div>

        {/* CPU 2 (Top Right) */}
        <div className="absolute top-1/4 right-10 md:right-32 flex flex-col items-center">
          <div className="flex -space-x-8 mb-2">
            <div className="absolute -left-6 bottom-4"><ChipStack /></div>
            {/* Logic to reveal cards at showdown */}
            {gameState.isActive || cpu2Parsed.length === 0 ? (
              <>
                <ClassicCard faceDown={true} index={2} isHoleCard={true} />
                <ClassicCard faceDown={true} index={3} isHoleCard={true} />
              </>
            ) : (
              cpu2Parsed.map((card, i) => <ClassicCard key={"cpu2"+i} card={card} index={i} isHoleCard={true} />)
            )}
          </div>
          <PlayerPod name="CPU 2" balance="990" />
        </div>

        {/* Center Board (Pot & Community Cards) */}
        <div className="flex flex-col items-center justify-center space-y-4 z-10 -mt-10">
          
          {/* Pot Display */}
          <div className="flex flex-col items-center">
            <div className="flex space-x-2 mb-2">
               <div className="w-6 h-6 rounded-full border-2 border-black bg-white shadow-md flex items-center justify-center"><div className="w-3 h-3 border border-black rounded-full" /></div>
               <div className="w-6 h-6 rounded-full border-2 border-black bg-blue-500 shadow-md flex items-center justify-center"><div className="w-3 h-3 border border-black rounded-full" /></div>
            </div>
            <motion.div 
              key={gameState.potSize}
              initial={{ scale: 1.5 }} animate={{ scale: 1 }}
              className="text-4xl md:text-6xl font-black text-white drop-shadow-[0_4px_4px_rgba(0,0,0,1)] tracking-widest"
              style={{ WebkitTextStroke: '2px black' }}
            >
              ${gameState.potSize}
            </motion.div>
          </div>
          
          {/* Community Cards */}
          <div className="flex space-x-2 min-h-[120px] items-center p-2 rounded-xl">
            {commCards.length === 0 && gameState.isActive && <div className="text-white/30 font-bold uppercase tracking-widest">Awaiting Flop</div>}
            {commCards.map((card, i) => (
              <ClassicCard key={card.id + i} card={card} index={i} />
            ))}
          </div>
        </div>

        {/* User (Bottom Center) */}
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className="relative flex -space-x-4">
            <div className="absolute -left-10 bottom-4"><ChipStack /></div>
            {myCards.length > 0 ? (
              myCards.map((card, i) => <ClassicCard key={card.id + i} card={card} index={i} isHoleCard={true} />)
            ) : (
              <div className="w-32 h-24 border-2 border-dashed border-white/20 rounded-xl flex items-center justify-center text-white/30 font-bold">DEAL</div>
            )}
            <div className="absolute -right-10 bottom-4"><ChipStack /></div>
          </div>
          <PlayerPod name="You" balance="990" isTurn={gameState.isActive} />
        </div>

        {/* Flying Chips Animation Overlay */}
        <AnimatePresence>
          {flyingChips && (
            <motion.div
              initial={{ opacity: 1, y: 150, scale: 1 }}
              animate={{ opacity: 0, y: -50, scale: 0.5 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="absolute bottom-40 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
            >
              <div className="w-8 h-8 rounded-full border-[3px] border-white bg-yellow-500 shadow-xl" />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* --- GLOSSY ACTION BAR --- */}
      <div className="h-24 bg-gradient-to-b from-gray-800 to-black border-t-4 border-gray-900 flex items-center justify-center space-x-4 px-4 z-20">
        
        {!gameState.isActive && !gameState.winnerId && (
          <button 
            onClick={() => startHand(10)} 
            disabled={isProcessing}
            className="px-10 py-3 bg-gradient-to-b from-gray-200 to-gray-400 border-2 border-black rounded-xl text-black font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-white hover:to-gray-300 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
          >
            {isProcessing ? "SHUFFLING..." : "DEAL HAND"}
          </button>
        )}

        {gameState.isActive && commCards.length < 5 && (
          <>
            <button 
              onClick={() => playTurn(0, 0)} 
              disabled={isProcessing}
              className="px-8 py-3 bg-gradient-to-b from-red-600 to-red-800 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-red-50 hover:to-red-700 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
            >
              FOLD
            </button>
            <button 
              onClick={() => playTurn(1, 10)} 
              disabled={isProcessing}
              className="px-12 py-3 bg-gradient-to-b from-blue-500 to-blue-700 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-blue-400 hover:to-blue-600 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
            >
              {isProcessing ? "WAIT..." : "CALL $10"}
            </button>
          </>
        )}

        {gameState.isActive && commCards.length === 5 && (
          <button 
            onClick={resolveHand} 
            disabled={isProcessing}
            className="px-12 py-3 bg-gradient-to-b from-yellow-400 to-yellow-600 border-2 border-black rounded-xl text-black font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-yellow-300 hover:to-yellow-500 active:translate-y-1 active:shadow-none transition-all"
          >
            {isProcessing ? "EVALUATING..." : "SHOWDOWN"}
          </button>
        )}

        {gameState.winnerId && !gameState.isActive && (
           <div className="flex items-center space-x-6">
             <div className="text-3xl font-black text-yellow-400 drop-shadow-md" style={{ WebkitTextStroke: '1px black' }}>
               {gameState.winnerId === "0" ? "YOU WON!" : `CPU ${gameState.winnerId} WINS`}
             </div>
             <button 
              onClick={() => startHand(10)} 
              className="px-8 py-3 bg-gradient-to-b from-green-500 to-green-700 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-green-400 hover:to-green-600 active:translate-y-1 active:shadow-none transition-all"
            >
              NEXT HAND
            </button>
           </div>
        )}

      </div>
    </div>
  );
}







// "use client";

// import { useState, useEffect } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';
// import { useSessionKey } from '@/hooks/useSessionKey';
// import { usePokerEngine } from '@/hooks/usePokerEngine';
// import { parseHexCards } from '@/utils/deckHelpers';
// import SessionModal from '@/components/ui/SessionModal';
// import Link from 'next/link';

// // --- SUB-COMPONENTS FOR CLASSIC UI ---

// const ClassicCard = ({ card, index = 0, faceDown = false, isHoleCard = false }) => {
//   const dealAnim = {
//     initial: { opacity: 0, y: -400, x: 0, scale: 0.5, rotateZ: 180 },
//     animate: { opacity: 1, y: 0, x: 0, scale: 1, rotateZ: isHoleCard ? (index === 0 ? -10 : 10) : 0 },
//   };

//   if (faceDown || !card) {
//     return (
//       <motion.div 
//         initial={dealAnim.initial} animate={dealAnim.animate} transition={{ delay: index * 0.1, type: "spring", damping: 15 }}
//         className="w-16 h-24 md:w-20 md:h-28 rounded-lg border border-black/50 bg-blue-600 shadow-[2px_2px_5px_rgba(0,0,0,0.5)] overflow-hidden"
//       >
//         <div className="w-full h-full border-[3px] border-white/20 bg-[repeating-linear-gradient(45deg,transparent,transparent_4px,rgba(255,255,255,0.1)_4px,rgba(255,255,255,0.1)_8px)]" />
//       </motion.div>
//     );
//   }

//   return (
//     <motion.div 
//       initial={dealAnim.initial} animate={dealAnim.animate} transition={{ delay: index * 0.1, type: "spring", damping: 15 }}
//       className="w-16 h-24 md:w-20 md:h-28 bg-white rounded-lg shadow-[2px_2px_5px_rgba(0,0,0,0.5)] flex flex-col justify-between p-1 border border-gray-400 select-none"
//     >
//       <div className={`text-sm md:text-base font-bold leading-none ${card.color}`}>{card.rank}</div>
//       <div className={`text-3xl md:text-4xl self-center ${card.color}`}>{card.suit}</div>
//       <div className={`text-sm md:text-base font-bold leading-none self-end rotate-180 ${card.color}`}>{card.rank}</div>
//     </motion.div>
//   );
// };

// const PlayerPod = ({ name, balance, isTurn, hasFolded }) => (
//   <div className={`flex flex-col items-center mt-2 z-10 transition-all duration-500 ${hasFolded ? 'opacity-40 grayscale' : ''}`}>
//     <div className={`bg-[#900] border-2 border-black text-white font-bold px-6 py-0.5 text-xs shadow-[0_4px_4px_rgba(0,0,0,0.6)] ${isTurn ? 'ring-2 ring-yellow-400 animate-pulse' : ''}`}>
//       ${balance}
//     </div>
//     <div className="bg-[#ddd] border-2 border-t-0 border-black text-black font-bold px-4 w-[85%] text-center text-[10px] pb-0.5 shadow-[0_4px_4px_rgba(0,0,0,0.6)]">
//       {name}
//     </div>
//   </div>
// );

// const ChipStack = () => (
//   <div className="flex flex-col-reverse -space-y-2 -space-y-reverse items-center drop-shadow-lg">
//     {[1, 2, 3].map((i) => (
//       <div key={i} className="w-6 h-2 bg-blue-500 rounded-full border border-white flex items-center justify-center shadow-sm">
//         <div className="w-4 h-1 bg-white/40 rounded-full" />
//       </div>
//     ))}
//   </div>
// );

// const ActionBubble = ({ text }) => (
//   <motion.div
//     initial={{ opacity: 0, y: 10, scale: 0.8 }}
//     animate={{ opacity: 1, y: -40, scale: 1 }}
//     exit={{ opacity: 0, scale: 0.8 }}
//     className="absolute top-0 left-1/2 -translate-x-1/2 bg-green-600 border-2 border-white text-white font-black px-4 py-1 rounded-full text-sm z-50 whitespace-nowrap shadow-[0_0_15px_rgba(22,163,74,0.8)]"
//   >
//     {text}
//   </motion.div>
// );

// // --- MAIN GAME BOARD ---

// export default function GameBoard() {
//   const { sessionWallet, authorizeSession, isAuthorizing } = useSessionKey();
//   const { gameState, isProcessing, startHand, playTurn, resolveHand } = usePokerEngine(sessionWallet);
  
//   const [flyingChips, setFlyingChips] = useState(false);
//   const [betAmount, setBetAmount] = useState(10);
  
//   // NEW: Independent Action Trackers for the CPUs
//   const [cpu1Folded, setCpu1Folded] = useState(false);
//   const [cpu2Folded, setCpu2Folded] = useState(false);
//   const [cpu1BubbleText, setCpu1BubbleText] = useState(null);
//   const [cpu2BubbleText, setCpu2BubbleText] = useState(null);

//   const myCards = parseHexCards(gameState.holeCards);
//   const commCards = parseHexCards(gameState.communityCards);
//   const cpu1Parsed = parseHexCards(gameState.cpu1Cards);
//   const cpu2Parsed = parseHexCards(gameState.cpu2Cards);

//   // Global Fold Logic (for early wins and your own folds)
//   const bothCpusFoldedEarly = !gameState.isActive && gameState.winnerId === "0" && commCards.length < 5;
//   const youFolded = !gameState.isActive && gameState.winnerId === "3";

//   // Consolidate specific CPU folds and global folds
//   const isCpu1Out = cpu1Folded || bothCpusFoldedEarly;
//   const isCpu2Out = cpu2Folded || bothCpusFoldedEarly;

//   // Trigger flying chips when pot increases
//   useEffect(() => {
//     if (gameState.potSize > 0) {
//       setFlyingChips(true);
//       setTimeout(() => setFlyingChips(false), 600);
//     }
//   }, [gameState.potSize]);

//   // Execute Bet & Wait for the direct response from the Engine
//   const executeBet = async () => {
//     // playTurn now returns { cpu1: "MATCHED $X" | "FOLDED", cpu2: ... }
//     const actions = await playTurn(1, betAmount);
    
//     if (actions) {
//       // Handle CPU 1
//       if (actions.cpu1 === "FOLDED") {
//         setCpu1Folded(true);
//       } else if (actions.cpu1) {
//         setCpu1BubbleText(actions.cpu1);
//       }

//       // Handle CPU 2
//       if (actions.cpu2 === "FOLDED") {
//         setCpu2Folded(true);
//       } else if (actions.cpu2) {
//         setCpu2BubbleText(actions.cpu2);
//       }

//       // Clear the green bubbles after a few seconds
//       setTimeout(() => {
//         setCpu1BubbleText(null);
//         setCpu2BubbleText(null);
//       }, 3500);
//     }
//   };

//   // Wrapper for starting a hand to reset all local UI state
//   const handleStartHand = () => {
//     setBetAmount(10);
//     setCpu1Folded(false);
//     setCpu2Folded(false);
//     setCpu1BubbleText(null);
//     setCpu2BubbleText(null);
//     startHand(10);
//   };

//   if (!sessionWallet) {
//     return (
//       <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] flex flex-col">
//         <SessionModal authorizeSession={authorizeSession} isAuthorizing={isAuthorizing} />
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-[radial-gradient(circle_at_center,_#115e29_0%,_#052e11_100%)] flex flex-col font-sans relative overflow-hidden">
      
//       <div className="absolute top-4 left-4 z-20">
//         <Link href="/" className="w-12 h-12 bg-black border-2 border-white rounded-xl flex items-center justify-center hover:bg-gray-800 shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
//           <span className="text-white text-2xl">🏠</span>
//         </Link>
//       </div>

//       <main className="flex-grow flex items-center justify-center p-4 relative">
        
//         {/* CPU 1 (Top Left) */}
//         <div className="absolute top-1/4 left-10 md:left-32 flex flex-col items-center">
//           <div className="relative flex -space-x-8 mb-2">
            
//             <AnimatePresence>
//               {cpu1BubbleText && !isCpu1Out && <ActionBubble text={cpu1BubbleText} />}
//             </AnimatePresence>

//             {/* FOLDED STAMP */}
//             {isCpu1Out && (
//               <div className="absolute inset-0 z-50 bg-black/60 rounded-xl flex items-center justify-center">
//                  <span className="text-red-500 font-black tracking-widest text-lg rotate-[-15deg] border-4 border-red-500 px-2 py-1 bg-black/80 shadow-2xl">FOLDED</span>
//               </div>
//             )}

//             {gameState.isActive || cpu1Parsed.length === 0 ? (
//               <><ClassicCard faceDown={true} index={0} isHoleCard={true} /><ClassicCard faceDown={true} index={1} isHoleCard={true} /></>
//             ) : (
//               cpu1Parsed.map((card, i) => <ClassicCard key={"cpu1"+i} card={card} index={i} isHoleCard={true} />)
//             )}
//             <div className="absolute -right-6 bottom-4"><ChipStack /></div>
//           </div>
//           <PlayerPod name="CPU 1" balance="990" hasFolded={isCpu1Out} />
//         </div>

//         {/* CPU 2 (Top Right) */}
//         <div className="absolute top-1/4 right-10 md:right-32 flex flex-col items-center">
//           <div className="relative flex -space-x-8 mb-2">
            
//             <AnimatePresence>
//               {cpu2BubbleText && !isCpu2Out && <ActionBubble text={cpu2BubbleText} />}
//             </AnimatePresence>

//             {/* FOLDED STAMP */}
//             {isCpu2Out && (
//               <div className="absolute inset-0 z-50 bg-black/60 rounded-xl flex items-center justify-center">
//                  <span className="text-red-500 font-black tracking-widest text-lg rotate-[-15deg] border-4 border-red-500 px-2 py-1 bg-black/80 shadow-2xl">FOLDED</span>
//               </div>
//             )}

//             <div className="absolute -left-6 bottom-4"><ChipStack /></div>
//             {gameState.isActive || cpu2Parsed.length === 0 ? (
//               <><ClassicCard faceDown={true} index={2} isHoleCard={true} /><ClassicCard faceDown={true} index={3} isHoleCard={true} /></>
//             ) : (
//               cpu2Parsed.map((card, i) => <ClassicCard key={"cpu2"+i} card={card} index={i} isHoleCard={true} />)
//             )}
//           </div>
//           <PlayerPod name="CPU 2" balance="990" hasFolded={isCpu2Out} />
//         </div>

//         {/* Center Board (Pot & Community Cards) */}
//         <div className="flex flex-col items-center justify-center space-y-4 z-10 -mt-10">
//           <div className="flex flex-col items-center">
//             <div className="flex space-x-2 mb-2">
//                <div className="w-6 h-6 rounded-full border-2 border-black bg-white shadow-md flex items-center justify-center"><div className="w-3 h-3 border border-black rounded-full" /></div>
//                <div className="w-6 h-6 rounded-full border-2 border-black bg-blue-500 shadow-md flex items-center justify-center"><div className="w-3 h-3 border border-black rounded-full" /></div>
//             </div>
            
//             {/* The TRUTH Pot - Directly from Blockchain */}
//             <motion.div 
//               key={gameState.potSize}
//               initial={{ scale: 1.5 }} animate={{ scale: 1 }}
//               className="text-4xl md:text-6xl font-black text-white drop-shadow-[0_4px_4px_rgba(0,0,0,1)] tracking-widest"
//               style={{ WebkitTextStroke: '2px black' }}
//             >
//               ${gameState.potSize}
//             </motion.div>
//           </div>
          
//           <div className="flex space-x-2 min-h-[120px] items-center p-2 rounded-xl">
//             {commCards.length === 0 && gameState.isActive && <div className="text-white/30 font-bold uppercase tracking-widest">Awaiting Flop</div>}
//             {commCards.map((card, i) => (
//               <ClassicCard key={card.id + i} card={card} index={i} />
//             ))}
//           </div>
//         </div>

//         {/* User (Bottom Center) */}
//         <div className="absolute bottom-28 left-1/2 -translate-x-1/2 flex flex-col items-center">
//           <div className="relative flex -space-x-4">
            
//             {/* USER FOLDED STAMP */}
//             {youFolded && (
//               <div className="absolute inset-0 z-50 bg-black/60 rounded-xl flex items-center justify-center">
//                  <span className="text-gray-300 font-black tracking-widest text-lg rotate-[-15deg] border-4 border-gray-300 px-2 py-1 bg-black/80 shadow-2xl">FOLDED</span>
//               </div>
//             )}

//             <div className="absolute -left-10 bottom-4"><ChipStack /></div>
//             {myCards.length > 0 ? (
//               myCards.map((card, i) => <ClassicCard key={card.id + i} card={card} index={i} isHoleCard={true} />)
//             ) : (
//               <div className="w-32 h-24 border-2 border-dashed border-white/20 rounded-xl flex items-center justify-center text-white/30 font-bold">DEAL</div>
//             )}
//             <div className="absolute -right-10 bottom-4"><ChipStack /></div>
//           </div>
//           <PlayerPod name="You" balance="990" isTurn={gameState.isActive} hasFolded={youFolded} />
//         </div>

//         <AnimatePresence>
//           {flyingChips && (
//             <motion.div
//               initial={{ opacity: 1, y: 150, scale: 1 }}
//               animate={{ opacity: 0, y: -50, scale: 0.5 }}
//               exit={{ opacity: 0 }}
//               transition={{ duration: 0.5, ease: "easeOut" }}
//               className="absolute bottom-40 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
//             >
//               <div className="w-8 h-8 rounded-full border-[3px] border-white bg-yellow-500 shadow-xl" />
//             </motion.div>
//           )}
//         </AnimatePresence>
//       </main>

//       {/* --- GLOSSY ACTION BAR --- */}
//       <div className="h-24 bg-gradient-to-b from-gray-800 to-black border-t-4 border-gray-900 flex items-center justify-center space-x-4 px-4 z-20">
        
//         {!gameState.isActive && !gameState.winnerId && (
//           <button 
//             onClick={handleStartHand}
//             disabled={isProcessing}
//             className="px-10 py-3 bg-gradient-to-b from-gray-200 to-gray-400 border-2 border-black rounded-xl text-black font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-white hover:to-gray-300 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
//           >
//             {isProcessing ? "SHUFFLING..." : "DEAL HAND"}
//           </button>
//         )}

//         {gameState.isActive && commCards.length < 5 && (
//           <>
//             <button 
//               onClick={() => playTurn(0, 0)} 
//               disabled={isProcessing}
//               className="px-8 py-3 bg-gradient-to-b from-red-600 to-red-800 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-red-50 hover:to-red-700 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
//             >
//               FOLD
//             </button>

//             {/* Adjustable Bet Slider */}
//             <div className="hidden sm:flex flex-col items-center justify-center px-4 py-1 bg-black/50 border border-white/20 rounded-xl shadow-inner">
//                <input 
//                  type="range" 
//                  min="10" 
//                  max="200" 
//                  step="10" 
//                  value={betAmount} 
//                  onChange={(e) => setBetAmount(Number(e.target.value))}
//                  className="w-24 md:w-32 accent-blue-500 cursor-pointer"
//                />
//                <span className="text-white/60 text-[10px] font-bold tracking-widest uppercase mt-1">Adjust Bet</span>
//             </div>

//             <button 
//               onClick={executeBet} 
//               disabled={isProcessing}
//               className="px-8 md:px-12 py-3 bg-gradient-to-b from-blue-500 to-blue-700 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-blue-400 hover:to-blue-600 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50 flex items-center justify-center"
//             >
//               {isProcessing ? "WAIT..." : `BET $${betAmount}`}
//             </button>
//           </>
//         )}

//         {gameState.isActive && commCards.length === 5 && (
//           <button 
//             onClick={resolveHand} 
//             disabled={isProcessing}
//             className="px-12 py-3 bg-gradient-to-b from-yellow-400 to-yellow-600 border-2 border-black rounded-xl text-black font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-yellow-300 hover:to-yellow-500 active:translate-y-1 active:shadow-none transition-all"
//           >
//             {isProcessing ? "EVALUATING..." : "SHOWDOWN"}
//           </button>
//         )}

//         {gameState.winnerId && !gameState.isActive && (
//            <div className="flex items-center space-x-6">
//              <div className="text-3xl font-black text-yellow-400 drop-shadow-md" style={{ WebkitTextStroke: '1px black' }}>
//                {gameState.winnerId === "0" ? "YOU WON!" : (gameState.winnerId === "3" ? "HOUSE WINS" : `CPU ${gameState.winnerId} WINS`)}
//              </div>
//              <button 
//               onClick={handleStartHand} 
//               className="px-8 py-3 bg-gradient-to-b from-green-500 to-green-700 border-2 border-black rounded-xl text-white font-black text-xl shadow-[0_4px_0_rgba(0,0,0,1)] hover:from-green-400 hover:to-green-600 active:translate-y-1 active:shadow-none transition-all"
//             >
//               NEXT HAND
//             </button>
//            </div>
//         )}

//       </div>
//     </div>
//   );
// }