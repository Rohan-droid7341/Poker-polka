// src/utils/deckHelpers.js

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export function parseHexCards(hexString) {
  if (!hexString || hexString === '0x') return [];
  
  // Remove '0x' and split into 2-character (1 byte) chunks
  const cleanHex = hexString.replace('0x', '');
  const bytes = cleanHex.match(/.{1,2}/g) || [];
  
  return bytes.map((byte) => {
    const cardValue = parseInt(byte, 16);
    // Safety check in case of empty bytes
    if (isNaN(cardValue) || cardValue > 51) return null; 

    const suitIndex = Math.floor(cardValue / 13);
    const rankIndex = cardValue % 13;
    
    return {
      id: byte,
      suit: SUITS[suitIndex],
      rank: RANKS[rankIndex],
      color: (suitIndex === 1 || suitIndex === 2) ? 'text-red-500' : 'text-black'
    };
  }).filter(Boolean); // Remove nulls
}