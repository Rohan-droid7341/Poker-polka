#![no_std]
#![no_main]

// Import our custom modules
mod deck;
mod eval;
mod ai;

// Import the official pallet-revive safe wrappers (using your reference!)
use uapi::{HostFn, HostFnImpl as api, ReturnFlags};

#[panic_handler]
fn panic(_info: &core::panic::PanicInfo) -> ! {
    unsafe {
        core::arch::asm!("unimp");
        core::hint::unreachable_unchecked();
    }
}

/// Constructor — called once on deployment.
#[no_mangle]
#[polkavm_derive::polkavm_export]
pub extern "C" fn deploy() {}

/// Main entry point — called on each transaction/call.
#[no_mangle]
#[polkavm_derive::polkavm_export]
pub extern "C" fn call() {
    // Read the first byte to determine which function Solidity wants to run
    // 1 = Deal, 2 = AI Decision, 3 = Showdown
    let mut cmd = [0u8; 1];
    api::call_data_copy(&mut cmd, 0);

    // -------------------------------------------------------------------
    // ROUTE 1: Deal Cards
    // -------------------------------------------------------------------
    if cmd[0] == 1 {
        // Read 4 bytes of seed starting at offset 1
        let mut input_buf = [0u8; 4];
        api::call_data_copy(&mut input_buf, 1);
        
        let seed = u32::from_le_bytes(input_buf);
        let deck_array = deck::generate_shuffled_deck(seed);
        
        let mut output = [0u8; 6];
        output.copy_from_slice(&deck_array[0..6]);
        
        api::return_value(ReturnFlags::empty(), &output);
    } 
    // -------------------------------------------------------------------
    // ROUTE 2: AI Decision
    // -------------------------------------------------------------------
    else if cmd[0] == 2 {
        // Read 14 bytes of payload starting at offset 1
        let mut input_buf = [0u8; 14];
        api::call_data_copy(&mut input_buf, 1);
        
        let cpu1_cards = [input_buf[0], input_buf[1]];
        let cpu2_cards = [input_buf[2], input_buf[3]];
        let num_community = input_buf[4] as usize;
        
        let community_cards = if num_community > 0 && num_community <= 5 {
            &input_buf[5..(5 + num_community)]
        } else {
            &[]
        };
        
        let amount_to_call = u32::from_le_bytes([input_buf[10], input_buf[11], input_buf[12], input_buf[13]]);
        let dummy_pot_size = amount_to_call * 3;

        let action1 = ai::decide_action(&cpu1_cards, community_cards, amount_to_call, dummy_pot_size);
        let action2 = ai::decide_action(&cpu2_cards, community_cards, amount_to_call, dummy_pot_size);

        let output = [action1, action2];
        api::return_value(ReturnFlags::empty(), &output);
    } 
    // -------------------------------------------------------------------
    // ROUTE 3: Resolve Showdown
    // -------------------------------------------------------------------
    else if cmd[0] == 3 {
        // Read 11 bytes of payload starting at offset 1
        let mut input_buf = [0u8; 11];
        api::call_data_copy(&mut input_buf, 1);
        
        let community = &input_buf[0..5];
        
        let mut user_hand = [0u8; 7];
        user_hand[0..5].copy_from_slice(community);
        user_hand[5] = input_buf[5];
        user_hand[6] = input_buf[6];

        let mut cpu1_hand = [0u8; 7];
        cpu1_hand[0..5].copy_from_slice(community);
        cpu1_hand[5] = input_buf[7];
        cpu1_hand[6] = input_buf[8];

        let mut cpu2_hand = [0u8; 7];
        cpu2_hand[0..5].copy_from_slice(community);
        cpu2_hand[5] = input_buf[9];
        cpu2_hand[6] = input_buf[10];

        let user_score = eval::get_hand_score(&user_hand);
        let cpu1_score = eval::get_hand_score(&cpu1_hand);
        let cpu2_score = eval::get_hand_score(&cpu2_hand);

        let mut winner_id: u8 = 0;
        let mut best_score = user_score;

        if cpu1_score > best_score {
            best_score = cpu1_score;
            winner_id = 1;
        }
        if cpu2_score > best_score {
            winner_id = 2;
        }

        let output = [winner_id];
        api::return_value(ReturnFlags::empty(), &output);
    } 
    // -------------------------------------------------------------------
    // ERROR: Unknown command
    // -------------------------------------------------------------------
    else {
        // Revert the transaction if Solidity sends a bad command byte
        api::return_value(ReturnFlags::REVERT, &[]);
    }
}