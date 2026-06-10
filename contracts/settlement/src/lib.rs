#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token, Address, Env, Vec,
};

#[contracttype]
#[derive(Clone)]
pub struct Settlement {
    pub from: Address,
    pub to: Address,
    pub amount: i128,
    pub settled: bool,
    pub timestamp: u64,
}

#[contracttype]
pub enum DataKey {
    Admin,
    Token,
    NextId,
    Settlement(u64),
    Pending,
    TotalSettled,
}

#[contract]
pub struct SettlementContract;

#[contractimpl]
impl SettlementContract {
    pub fn initialize(env: Env, admin: Address, token: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::Token, &token);
        env.storage().instance().set(&DataKey::NextId, &1_u64);
        env.storage().instance().set(&DataKey::TotalSettled, &0_i128);
        let empty: Vec<u64> = Vec::new(&env);
        env.storage().instance().set(&DataKey::Pending, &empty);
    }

    /// Queue a settlement - caller escrows funds
    pub fn queue_settlement(env: Env, from: Address, to: Address, amount: i128) -> u64 {
        from.require_auth();
        assert!(amount > 0, "amount must be positive");

        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        token::Client::new(&env, &token).transfer(
            &from,
            &env.current_contract_address(),
            &amount,
        );

        let id: u64 = env.storage().instance().get(&DataKey::NextId).unwrap();
        env.storage().instance().set(&DataKey::NextId, &(id + 1));

        let s = Settlement {
            from: from.clone(),
            to: to.clone(),
            amount,
            settled: false,
            timestamp: env.ledger().timestamp(),
        };
        env.storage().persistent().set(&DataKey::Settlement(id), &s);

        let mut pending: Vec<u64> = env.storage().instance().get(&DataKey::Pending).unwrap();
        pending.push_back(id);
        env.storage().instance().set(&DataKey::Pending, &pending);

        env.events().publish((symbol_short!("queued"),), (id, from, to, amount));
        id
    }

    /// Admin executes all pending settlements in batch
    pub fn settle_all(env: Env, caller: Address) {
        caller.require_auth();
        let admin: Address = env.storage().instance().get(&DataKey::Admin).unwrap();
        assert!(caller == admin, "admin only");

        let pending: Vec<u64> = env.storage().instance().get(&DataKey::Pending).unwrap();
        let token: Address = env.storage().instance().get(&DataKey::Token).unwrap();
        let token_client = token::Client::new(&env, &token);
        let mut total: i128 = env.storage().instance().get(&DataKey::TotalSettled).unwrap();

        for id in pending.iter() {
            let mut s: Settlement = env.storage().persistent().get(&DataKey::Settlement(id)).unwrap();
            if !s.settled {
                token_client.transfer(&env.current_contract_address(), &s.to, &s.amount);
                s.settled = true;
                total += s.amount;
                env.storage().persistent().set(&DataKey::Settlement(id), &s);
                env.events().publish((symbol_short!("settled"),), (id, s.amount));
            }
        }

        env.storage().instance().set(&DataKey::TotalSettled, &total);
        let empty: Vec<u64> = Vec::new(&env);
        env.storage().instance().set(&DataKey::Pending, &empty);
    }

    pub fn get_settlement(env: Env, id: u64) -> Settlement {
        env.storage().persistent().get(&DataKey::Settlement(id)).expect("not found")
    }

    pub fn get_total_settled(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::TotalSettled).unwrap_or(0)
    }

    pub fn get_pending_count(env: Env) -> u32 {
        let pending: Vec<u64> = env
            .storage()
            .instance()
            .get(&DataKey::Pending)
            .unwrap_or(Vec::new(&env));
        pending.len()
    }
}
