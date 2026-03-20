"use client";

import { motion } from 'framer-motion';

export default function SessionModal({ authorizeSession, isAuthorizing }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-md w-full bg-gray-900 border border-cyan-500/50 rounded-3xl p-8 shadow-[0_0_50px_rgba(6,182,212,0.15)] text-center"
      >
        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-cyan-500/20 flex items-center justify-center text-3xl">
          🔐
        </div>
        <h2 className="text-2xl font-black text-white mb-4">Initialize Game Session</h2>
        <p className="text-gray-400 mb-8 leading-relaxed">
          To provide a seamless, Web2-like experience, we will create a temporary local session key. 
          You only need to sign <strong className="text-white">once</strong>, and your gameplay will be completely gasless and popup-free.
        </p>

        <button 
          onClick={authorizeSession}
          disabled={isAuthorizing}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
            isAuthorizing 
              ? "bg-gray-700 text-gray-400 cursor-not-allowed"
              : "bg-cyan-500 text-black hover:bg-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:-translate-y-1"
          }`}
        >
          {isAuthorizing ? "Authorizing Contracts..." : "Approve Session"}
        </button>
      </motion.div>
    </div>
  );
}