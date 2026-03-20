// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

interface IERC20 {
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
    function transfer(address recipient, uint256 amount) external returns (bool);
}

contract PokerCasino {
    IERC20 public chipToken;
    address public rustEngine; // The deployed .polkavm address
    
    // -------------------------------------------------------------------
    // STATE & SESSION LOGIC
    // -------------------------------------------------------------------
    mapping(address => uint256) public tableBalances;
    
    struct Session {
        address playerWallet;
        uint256 chipAllowance;
        uint256 expiresAt;
    }
    mapping(address => Session) public sessionKeys;

    struct GameState {
        bool isActive;
        uint256 potSize;
        uint256 currentBetToCall;
        bytes userHole;      
        bytes cpu1Hole;      
        bytes cpu2Hole;      
        bytes community;     
    }
    mapping(address => GameState) public activeGames;

    event HandStarted(address indexed player, bytes userCards);
    event TurnPlayed(address indexed player, uint256 potSize, bytes communityCards);
    event ShowdownResolved(address indexed player, uint8 winnerId, uint256 payout);
    // Actions: 0 = Fold, 1 = Call, 2 = Raise
    event CpuAction(uint8 indexed cpuId, uint8 action, uint256 betAmount);

    constructor(address _chipToken, address _rustEngine) {
        chipToken = IERC20(_chipToken);
        rustEngine = _rustEngine;
    }

    // -------------------------------------------------------------------
    // 1. BANKING & SESSION KEYS
    // -------------------------------------------------------------------
    function deposit(uint256 amount) external {
        require(chipToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        tableBalances[msg.sender] += amount;
    }

    function withdraw(uint256 amount) external {
        // Withdrawals must always go to the real wallet, not a session key
        require(tableBalances[msg.sender] >= amount, "Insufficient balance");
        tableBalances[msg.sender] -= amount;
        require(chipToken.transfer(msg.sender, amount), "Transfer failed");
    }

    function createSession(address tempKey, uint256 allowance, uint256 duration) external {
        require(tableBalances[msg.sender] >= allowance, "Allowance exceeds balance");
        sessionKeys[tempKey] = Session({
            playerWallet: msg.sender,
            chipAllowance: allowance,
            expiresAt: block.timestamp + duration
        });
    }

    function _resolvePlayer(address caller) internal view returns (address) {
        if (sessionKeys[caller].expiresAt > block.timestamp) {
            return sessionKeys[caller].playerWallet;
        }
        return caller;
    }

    // -------------------------------------------------------------------
    // 2. THE POLKAVM BRIDGE
    // -------------------------------------------------------------------
    function _callRustDeal(uint32 seed) internal returns (bytes memory) {
        bytes memory payload = new bytes(5);
        payload[0] = 0x01; // CMD 1
        payload[1] = bytes1(uint8(seed));
        payload[2] = bytes1(uint8(seed >> 8));
        payload[3] = bytes1(uint8(seed >> 16));
        payload[4] = bytes1(uint8(seed >> 24));

        (bool success, bytes memory result) = rustEngine.call(payload);
        require(success && result.length == 6, "Rust deal failed");
        return result;
    }

    function _callRustAI(GameState memory game) internal returns (uint8, uint8) {
        bytes memory payload = new bytes(15);
        payload[0] = 0x02; // CMD 2
        payload[1] = game.cpu1Hole[0]; payload[2] = game.cpu1Hole[1];
        payload[3] = game.cpu2Hole[0]; payload[4] = game.cpu2Hole[1];
        
        uint8 numComm = uint8(game.community.length);
        payload[5] = bytes1(numComm);
        
        for(uint i = 0; i < 5; i++) {
            payload[6 + i] = i < numComm ? game.community[i] : bytes1(0);
        }

        uint32 amt = uint32(game.currentBetToCall);
        payload[11] = bytes1(uint8(amt));
        payload[12] = bytes1(uint8(amt >> 8));
        payload[13] = bytes1(uint8(amt >> 16));
        payload[14] = bytes1(uint8(amt >> 24));

        // Cross the VM Boundary
        (bool success, bytes memory res) = rustEngine.call(payload);
        
        
        // If Rust panics (e.g., an array out-of-bounds because there are 0 community cards),
        // we catch the failure instead of crashing the transaction, and default to "Call" (1).
        if (!success || res.length != 2) {
            return (1, 1);
        }
        
        return (uint8(res[0]), uint8(res[1]));
    }

    function _callRustShowdown(GameState memory game) internal returns (uint8) {
        bytes memory payload = new bytes(12);
        payload[0] = 0x03; // CMD 3
        for(uint i = 0; i < 5; i++) { payload[1 + i] = game.community[i]; }
        payload[6] = game.userHole[0]; payload[7] = game.userHole[1];
        payload[8] = game.cpu1Hole[0]; payload[9] = game.cpu1Hole[1];
        payload[10] = game.cpu2Hole[0]; payload[11] = game.cpu2Hole[1];

        (bool success, bytes memory res) = rustEngine.call(payload);
        require(success && res.length == 1, "Rust Showdown failed");
        return uint8(res[0]);
    }

    // -------------------------------------------------------------------
    // 3. GAMEPLAY LOOP
    // -------------------------------------------------------------------
    function startHand(uint256 ante) external {
        address player = _resolvePlayer(msg.sender);
        
        if (player != msg.sender) {
            require(sessionKeys[msg.sender].chipAllowance >= ante, "Session empty");
            sessionKeys[msg.sender].chipAllowance -= ante;
        }

        require(tableBalances[player] >= ante, "Not enough chips");
        tableBalances[player] -= ante;

        uint32 seed = uint32(uint256(keccak256(abi.encodePacked(block.timestamp, msg.sender, gasleft()))) % type(uint32).max);
        bytes memory dealtCards = _callRustDeal(seed);

        bytes memory uHole = new bytes(2); uHole[0] = dealtCards[0]; uHole[1] = dealtCards[1];
        bytes memory c1Hole = new bytes(2); c1Hole[0] = dealtCards[2]; c1Hole[1] = dealtCards[3];
        bytes memory c2Hole = new bytes(2); c2Hole[0] = dealtCards[4]; c2Hole[1] = dealtCards[5];

        activeGames[player] = GameState({
            isActive: true,
            potSize: ante * 3,
            currentBetToCall: 0,
            userHole: uHole,
            cpu1Hole: c1Hole,
            cpu2Hole: c2Hole,
            community: new bytes(0)
        });

        emit HandStarted(player, uHole);
    }

    // User action: 0 = Fold, 1 = Check/Call/Bet
    function playTurn(uint8 action, uint256 betAmount) external {
        address player = _resolvePlayer(msg.sender);
        GameState storage game = activeGames[player];
        
        require(game.isActive, "No active game");
        require(game.community.length < 5, "At Showdown");

        // 1. If User Folds, game over.
        if (action == 0) {
            game.isActive = false; 
            emit ShowdownResolved(player, 3, 0); // 3 = House wins
            return;
        } 

        // 2. Process User's Bet
        if (betAmount > 0) {
            if (player != msg.sender) {
                require(sessionKeys[msg.sender].chipAllowance >= betAmount, "Session empty");
                sessionKeys[msg.sender].chipAllowance -= betAmount;
            }
            require(tableBalances[player] >= betAmount, "Not enough chips");
            tableBalances[player] -= betAmount;
            game.potSize += betAmount;
            game.currentBetToCall = betAmount;
        }

        // 3. THE RUST AI DECISION
        // We cross the VM boundary to ask ai.rs what the CPUs want to do!
        (uint8 cpu1Action, uint8 cpu2Action) = _callRustAI(game);

        // --- NEW EVENT EMISSION CODE STARTS HERE ---
        
        // Process CPU 1
        if (cpu1Action == 0) {
            emit CpuAction(1, 0, 0); // CPU 1 Folded
        } else {
            emit CpuAction(1, cpu1Action, game.currentBetToCall); // CPU 1 Called/Raised
            game.potSize += game.currentBetToCall;
        }

        // Process CPU 2
        if (cpu2Action == 0) {
            emit CpuAction(2, 0, 0); // CPU 2 Folded
        } else {
            emit CpuAction(2, cpu2Action, game.currentBetToCall); // CPU 2 Called/Raised
            game.potSize += game.currentBetToCall;
        }

        // EARLY WIN: If BOTH CPUs folded, you win instantly! Game Over.
        if (cpu1Action == 0 && cpu2Action == 0) {
            game.isActive = false;
            uint256 payout = game.potSize;
            tableBalances[player] += payout; // Give the player the pot
            emit ShowdownResolved(player, 0, payout); // 0 = Player won
            return; // Exit the function so we don't deal anymore cards
        }
        
        // --- NEW EVENT EMISSION CODE ENDS HERE ---

        // 4. Deal the Next Cards (Using the length hash fix)
        uint256 randomHash = uint256(keccak256(abi.encodePacked(block.timestamp, game.potSize, game.community.length)));
        
        if (game.community.length == 0) {
            game.community = new bytes(3); // Flop
            game.community[0] = bytes1(uint8(randomHash % 52));
            game.community[1] = bytes1(uint8((randomHash >> 8) % 52));
            game.community[2] = bytes1(uint8((randomHash >> 16) % 52));
        } else if (game.community.length == 3) {
            bytes memory newComm = new bytes(4); // Turn
            for(uint i=0; i<3; i++) newComm[i] = game.community[i];
            newComm[3] = bytes1(uint8(randomHash % 52));
            game.community = newComm;
        } else if (game.community.length == 4) {
            bytes memory newComm = new bytes(5); // River
            for(uint i=0; i<4; i++) newComm[i] = game.community[i];
            newComm[4] = bytes1(uint8(randomHash % 52));
            game.community = newComm;
        }

        emit TurnPlayed(player, game.potSize, game.community);
    }

    function resolveHand() external {
        address player = _resolvePlayer(msg.sender);
        GameState storage game = activeGames[player];
        require(game.isActive, "No active game");
        require(game.community.length == 5, "Not all cards dealt");

        uint8 winnerId = _callRustShowdown(game);
        
        uint256 payout = 0;
        if (winnerId == 0) {
            payout = game.potSize;
            tableBalances[player] += payout;
        } 
        
        game.isActive = false;
        emit ShowdownResolved(player, winnerId, payout);
    }
}