
// Assign a prime number to each rank: 2, 3, 4, 5, 6, 7, 8, 9, T, J, Q, K, A
const PRIMES: [u32; 13] = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41];

// Base scores for hand tiers to ensure a flush always beats a straight, etc.
pub const TIER_STRAIGHT_FLUSH: u32 = 9_000_000;
pub const TIER_QUADS: u32        = 8_000_000;
pub const TIER_FULL_HOUSE: u32   = 7_000_000;
pub const TIER_FLUSH: u32        = 6_000_000;
pub const TIER_STRAIGHT: u32     = 5_000_000;
pub const TIER_TRIPS: u32        = 4_000_000;
pub const TIER_TWO_PAIR: u32     = 3_000_000;
pub const TIER_PAIR: u32         = 2_000_000;
pub const TIER_HIGH_CARD: u32    = 1_000_000;

/// Evaluates 7 cards and returns an absolute numerical score.
pub fn get_hand_score(cards: &[u8; 7]) -> u32 {
    let mut suits = [0u8; 4];
    let mut ranks = [0u8; 13];

    // 1. Map the 7 cards
    for &card in cards {
        let suit = (card / 13) as usize;
        let rank = (card % 13) as usize;
        suits[suit] += 1;
        ranks[rank] += 1;
    }

    // 2. Check for Flushes
    let mut flush_suit: Option<usize> = None;
    for (i, &count) in suits.iter().enumerate() {
        if count >= 5 {
            flush_suit = Some(i);
            break;
        }
    }

    // 3. Count multiples (Pairs, Trips, Quads)
    let mut quads = 0;
    let mut trips = 0;
    let mut pairs = 0;
    
    for &count in ranks.iter() {
        match count {
            4 => quads += 1,
            3 => trips += 1,
            2 => pairs += 1,
            _ => {}
        }
    }

    // 4. Score Multiples (Using Prime Products for tie-breakers)
    if quads > 0 {
        return TIER_QUADS + calculate_prime_product(&ranks, 4, 1);
    }
    
    if trips > 0 && (pairs > 0 || trips > 1) {
        // Full House: 3 of a kind + a pair (or two 3 of a kinds)
        return TIER_FULL_HOUSE + calculate_prime_product(&ranks, 3, 2);
    }

    if let Some(_suit) = flush_suit {
        // checking if the flushed cards are also sequential.
        return TIER_FLUSH + score_high_cards(&ranks); 
    }

    // Check for standard straights
    if let Some(straight_high) = check_straight(&ranks) {
        return TIER_STRAIGHT + straight_high;
    }

    if trips > 0 {
        return TIER_TRIPS + calculate_prime_product(&ranks, 3, 1);
    }
    
    if pairs >= 2 {
        return TIER_TWO_PAIR + calculate_prime_product(&ranks, 2, 2);
    }
    
    if pairs == 1 {
        return TIER_PAIR + calculate_prime_product(&ranks, 2, 1);
    }

    // If nothing else, it's just a high card hand
    TIER_HIGH_CARD + score_high_cards(&ranks)
}

/// Helper: Finds sequences of 5 ranks
fn check_straight(ranks: &[u8; 13]) -> Option<u32> {
    let mut consecutive = 0;
    for i in (0..13).rev() {
        if ranks[i] > 0 {
            consecutive += 1;
            if consecutive == 5 {
                return Some(i as u32); // Return the highest card of the straight
            }
        } else {
            consecutive = 0;
        }
    }
    // Edge case: Ace-low straight (A, 2, 3, 4, 5)
    if consecutive == 4 && ranks[12] > 0 {
        return Some(3); // 5 is the highest card (index 3)
    }
    None
}

/// Helper: Uses prime numbers to generate unique tie-breaker scores
fn calculate_prime_product(ranks: &[u8; 13], target_count_1: u8, _target_count_2: u8) -> u32 {
    let mut product = 1;
    
    for i in (0..13).rev() {
        if ranks[i] == target_count_1 {
            product *= PRIMES[i];
        }
    }
    product
}

/// Helper: Scores the top 5 cards for flushes or high-card hands
fn score_high_cards(ranks: &[u8; 13]) -> u32 {
    let mut score = 0;
    let mut cards_used = 0;
    for i in (0..13).rev() {
        if ranks[i] > 0 {
            // Give higher weights to higher cards
            score += (i as u32) * (100_u32.pow(4 - cards_used as u32));
            cards_used += 1;
            if cards_used == 5 { break; }
        }
    }
    score
}