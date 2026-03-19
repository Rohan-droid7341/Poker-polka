
pub const DECK_SIZE: usize = 52;


pub struct XorShiftRng {
    state: u32,
}

impl XorShiftRng {
    pub fn new(seed: u32) -> Self {
        // Xorshift mathematically breaks if the state is exactly 0.
        let state = if seed == 0 { 1 } else { seed };
        Self { state }
    }

    /// Generates the next random 32-bit integer using bitwise shifts
    pub fn next_u32(&mut self) -> u32 {
        self.state ^= self.state << 13;
        self.state ^= self.state >> 17;
        self.state ^= self.state << 5;
        self.state
    }

    /// Returns a random number bounded between 0 and `bound` (exclusive)
    pub fn next_bounded(&mut self, bound: u32) -> u32 {
        self.next_u32() % bound
    }
}

/// Generates a fresh, shuffled deck of 52 cards using the provided VRF seed.
pub fn generate_shuffled_deck(seed: u32) -> [u8; DECK_SIZE] {
    let mut deck = [0u8; DECK_SIZE];
    let mut rng = XorShiftRng::new(seed);

    // 1. Initialize an ordered deck (0 to 51)
    for i in 0..DECK_SIZE {
        deck[i] = i as u8;
    }

    // 2. Fisher-Yates Shuffle Algorithm
    // We iterate backwards from 51 down to 1.
    for i in (1..DECK_SIZE).rev() {
        // Pick a random index `j` from 0 to `i` (inclusive)
        let j = rng.next_bounded((i as u32) + 1) as usize;
        
        // Swap elements at index `i` and `j`
        let temp = deck[i];
        deck[i] = deck[j];
        deck[j] = temp;
    }

    deck
}