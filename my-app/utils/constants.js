export const CHIP_TOKEN_ADDRESS = "0x84cBf68a7BfDeb13CEAbB546c44f82054C6B2F1c";
export const CASINO_ADDRESS = "0xE70C1B043D2bA0D9c2b59119f6AD5D46e8523F53";

export const CHIP_ABI = [
    "function mintFaucet() external",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function balanceOf(address account) external view returns (uint256)"
];

export const CASINO_ABI = [
    // Banking
    "function deposit(uint256 amount) external",
    "function withdraw(uint256 amount) external",
    "function createSession(address tempKey, uint256 allowance, uint256 duration) external",
    "function tableBalances(address) external view returns (uint256)",
    
    // Gameplay
    "function startHand(uint256 ante) external",
    "function playTurn(uint8 action, uint256 betAmount) external",
    "function resolveHand() external",
    
    // View Functions
    "function activeGames(address) external view returns (bool isActive, uint256 potSize, bytes holeCards, bytes communityCards, bytes cpu1Cards, bytes cpu2Cards)",
    
    // Events
    "event HandStarted(address indexed player, bytes userCards)",
    "event TurnPlayed(address indexed player, uint256 potSize, bytes communityCards)",
    "event CpuAction(uint8 indexed cpuId, uint8 action, uint256 betAmount)",
    "event ShowdownResolved(address indexed player, uint8 winnerId, uint256 payout)"
];