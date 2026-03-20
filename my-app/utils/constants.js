// Replace these with your ACTUAL deployed addresses
export const CHIP_TOKEN_ADDRESS = "0x84cBf68a7BfDeb13CEAbB546c44f82054C6B2F1c";
export const CASINO_ADDRESS = "0xe5AF43a385Ca8A5107b39bC1f77d7702af23B4dF";

export const CHIP_ABI = [
  "function mintFaucet() external",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function balanceOf(address account) external view returns (uint256)"
];

export const CASINO_ABI = [
  "function deposit(uint256 amount) external",
  "function withdraw(uint256 amount) external",
  "function createSession(address tempKey, uint256 allowance, uint256 duration) external",
  "function tableBalances(address) external view returns (uint256)",
  "function startHand(uint256 ante) external",
  "function playTurn(uint8 action, uint256 betAmount) external",
  "function resolveHand() external",
  "function activeGames(address) external view returns (bool, uint256, uint256, bytes, bytes, bytes, bytes)",
  "event HandStarted(address indexed player, bytes userCards)",
  "event TurnPlayed(address indexed player, uint256 potSize, bytes communityCards)",
  "event ShowdownResolved(address indexed player, uint8 winnerId, uint256 payout)"
];