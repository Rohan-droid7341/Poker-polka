#![no_std]

// Import our math engine to score the hands
use crate::eval::{get_hand_score, TIER_PAIR, TIER_TWO_PAIR, TIER_TRIPS};

// Define standard actions the EVM will understand
pub const ACTION_FOLD: u8  = 0;
pub const ACTION_CHECK_CALL: u8 = 1; // Check if bet is 0, Call if bet > 0
pub const ACTION_RAISE: u8 = 2;

/// The Brain of the CPU. 
/// Evaluates the current state and returns an action (0, 1, or 2).
pub fn decide_action(
    hole_cards: &[u8; 2], 
    community_cards: &[u8], // Can be length 0, 3, 4, or 5
    amount_to_call: u32, 
    pot_size: u32
) -> u8 {
    
    let is_free_to_play = amount_to_call == 0;

    // -----------------------------------------------------------
    // PHASE 1: PRE-FLOP LOGIC (0 Community Cards)
    // -----------------------------------------------------------
    if community_cards.len() == 0 {
        let rank1 = hole_cards[0] % 13;
        let rank2 = hole_cards[1] % 13;
        
        // Rule 1: Always play pocket pairs
        if rank1 == rank2 {
            return ACTION_RAISE;
        }
        
        // Rule 2: Play high cards (Jack, Queen, King, Ace are ranks 9, 10, 11, 12)
        if rank1 >= 9 || rank2 >= 9 {
            return ACTION_CHECK_CALL;
        }
        
        // Rule 3: Fold garbage unless checking is free
        return if is_free_to_play { ACTION_CHECK_CALL } else { ACTION_FOLD };
    }

    // -----------------------------------------------------------
    // PHASE 2: POST-FLOP LOGIC (3+ Community Cards)
    // -----------------------------------------------------------
    
    // To use our 7-card evaluator, we pad the missing community cards
    // with dummy values that won't trigger false positives.
    // (In a production engine, you'd evaluate 5 or 6 cards natively).
    let mut padded_hand = [0u8; 7];
    padded_hand[0] = hole_cards[0];
    padded_hand[1] = hole_cards[1];
    
    for i in 0..5 {
        if i < community_cards.len() {
            padded_hand[2 + i] = community_cards[i];
        } else {
            // Pad with distinct low cards to avoid accidental pairs/flushes
            // Ranks 0, 1, 2 of Suit 3 (Clubs)
            padded_hand[2 + i] = 39 + i as u8; 
        }
    }

    // Get the absolute strength of the CPU's hand
    let current_strength = get_hand_score(&padded_hand);

    // -----------------------------------------------------------
    // PHASE 3: THE BETTING MATH (Pot Odds)
    // -----------------------------------------------------------
    
    // If the CPU has a monster hand (Three of a Kind or better)
    if current_strength >= TIER_TRIPS {
        return ACTION_RAISE;
    }
    
    // If the CPU has a decent hand (Top Pair or Two Pair)
    if current_strength >= TIER_PAIR {
        // If the player is betting massive amounts, get cautious
        if amount_to_call > (pot_size / 2) && current_strength < TIER_TWO_PAIR {
            return ACTION_FOLD; // Don't call huge bets with just one pair
        }
        return ACTION_CHECK_CALL;
    }

    // The CPU has nothing (High Card). 
    // Bluff logic: 10% chance to bluff if no one has bet yet
    if is_free_to_play {
        // Hacky pseudo-random bluff using the first hole card as a seed
        if hole_cards[0] % 10 == 0 {
            return ACTION_RAISE; // BLUFF!
        }
        return ACTION_CHECK_CALL;
    }

    // CPU has nothing and faces a bet. Give up.
    ACTION_FOLD
}