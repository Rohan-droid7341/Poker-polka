# 🃏 Hybrid Poker dApp – Technical Roadmap

## 🏗️ System Architecture Summary

### 🔹 EVM (Solidity) — "Casino"
- Manages the **$CHIP ERC-20 token**
- Holds the **House Bankroll**
- Tracks **player balances**
- Controls the **betting flow and game state**

### 🔹 PolkaVM (Rust) — "AI Dealer"
- Stateless (or minimally stateful) oracle
- Handles:
  - RNG (Random Number Generation)
  - Card dealing
  - CPU decision-making
  - Hand evaluation (heavy computation)

---

# 📦 Part 1: Solidity Contracts (EVM)

## 🪙 Contract A: `$CHIP` Token (ERC-20)

Standard token for in-game betting.

### Functions

- `mint(address to, uint256 amount)`
  - **Admin only**
  - Mints total supply
  - Sends majority to `PokerCasino` (House Bankroll)

- Standard ERC-20:
  - `transfer`
  - `approve`
  - `balanceOf`
  - etc.

---

## 🎰 Contract B: `PokerCasino` (Game Engine & Vault)

Handles:
- User funds
- Poker game state machine

---

### 💰 1. Player Banking Functions

- `buyChips()`
  - Swap native token (e.g., `$DOT`) → `$CHIP`

- `depositChips(uint256 amount)`
  - Move chips → **Table Balance**
  - Avoids signing tx for every action

- `withdrawChips(uint256 amount)`
  - Cash out from Table Balance → wallet

---

### 🔄 2. Game Loop Functions (State-Changing)

- `startHand(uint256 anteAmount)`
  - Deduct ante
  - Set state → `PRE_FLOP`
  - Call Rust → generate deck + deal cards

- `playerAction(uint8 actionType, uint256 amount)`
  - Actions:
    - `0 = Fold`
    - `1 = Check`
    - `2 = Call`
    - `3 = Raise`
  - Updates:
    - `currentPot`
    - active bet

- `requestCPUMoves()`
  - Calls Rust for CPU decisions
  - Inputs:
    - pot size
    - community cards

- `advancePhase()`
  - Transitions:
    ```
    PRE_FLOP → FLOP → TURN → RIVER
    ```
  - Fetches community cards from Rust

- `settleHand()`
  - Called after RIVER (or early fold)
  - Calls Rust → evaluate winner
  - Outcomes:
    - Player wins → payout
    - CPU wins → house absorbs pot

---

### 👀 3. Frontend Helper Functions (View Only)

- `getGameState()`
  - Returns:
    - current phase
    - pot size
    - highest bet
    - active turn

- `getPlayerState(address player)`
  - Returns:
    - table balance
    - current bet
    - fold status

- `getCommunityCards()`
  - Returns revealed community cards

---

# ⚙️ Part 2: Rust Contract (PolkaVM)

Handles all heavy computation.

---

## 🎲 1. RNG & Dealing (Dealer Logic)

- `generate_deck(seed: [u8; 32]) -> [u8; 52]`
  - Uses **Fisher-Yates shuffle**
  - Produces randomized deck

- `deal_initial_cards(deck: &mut [u8; 52], num_cpus: u8) -> InitialDeal`
  - Deals:
    - 2 cards → player (returned to Solidity)
    - CPU cards → stored internally

- `deal_community_cards(deck: &mut [u8; 52], count: u8) -> Vec<u8>`
  - Deals:
    - 3 cards → Flop
    - 1 card → Turn / River

---

## 🤖 2. AI Engine (CPU Players)


- Evaluates:
  - Hand strength
  - Pot odds
- Returns:
  - Fold / Call / Raise decisions

---

## 🧠 3. Hand Evaluation Engine

- `evaluate_poker_hand(hole_cards: [u8; 2], community_cards: [u8; 5]) -> u32`
  - Uses:
    - Bitwise operations
    - Rank + suit mapping
  - Outputs:
    - Numerical hand strength score
    - (e.g., Royal Flush = max score)

---

## 🏆 Winner Determination


- Evaluates all players
- Returns:
  - Winner ID
  - Or tie result

---

# 🚀 Summary

- **Solidity = Money + Game State**
- **Rust = Logic + Computation**
- Clean separation:
  - Cheap operations on-chain (EVM)
  - Expensive logic offloaded (PolkaVM)

---

> Basically: Solidity handles the chips 💰, Rust handles the brains 🧠 — and together they run a fully on-chain casino without melting gas fees like a GPU mining in 2021 😭