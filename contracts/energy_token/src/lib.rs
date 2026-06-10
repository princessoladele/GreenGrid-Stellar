#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, symbol_short, token, Address, Env, String};

#[contracttype]
pub enum DataKey {
    Admin,
    TokenId,
    TotalGenerated,
    GeneratorBalance(Address),
}

#[contracttype]
#[derive(Clone)]
pub struct GenerationRecord {
    pub generator: Address,
    pub kwh: i128,
    pub timestamp: u64,
    pub source: String, // "solar", "wind", "hydro"
}

#[contract]
pub struct EnergyTokenContract;

#[contractimpl]
impl EnergyTokenContract {
    /// Initialize with admin and the energy token contract address
    pub fn initialize(env: Env, admin: Address, token_id: Address) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::TokenId, &token_id);
        env.storage().instance().set(&DataKey::TotalGenerated, &0_i128);
    }

    /// Record energy generation and mint equivalent tokens (1 kWh = 1 token unit)
    pub fn record_generation(
        env: Env,
        generator: Address,
        kwh: i128,
        source: String,
    ) {
        generator.require_auth();
        assert!(kwh > 0, "kwh must be positive");

        let token_id: Address = env.storage().instance().get(&DataKey::TokenId).unwrap();
        let token_client = token::StellarAssetClient::new(&env, &token_id);
        token_client.mint(&generator, &kwh);

        let prev: i128 = env
            .storage()
            .persistent()
            .get(&DataKey::GeneratorBalance(generator.clone()))
            .unwrap_or(0);
        env.storage()
            .persistent()
            .set(&DataKey::GeneratorBalance(generator.clone()), &(prev + kwh));

        let total: i128 = env.storage().instance().get(&DataKey::TotalGenerated).unwrap();
        env.storage().instance().set(&DataKey::TotalGenerated, &(total + kwh));

        env.events().publish(
            (symbol_short!("gen"),),
            GenerationRecord {
                generator,
                kwh,
                timestamp: env.ledger().timestamp(),
                source,
            },
        );
    }

    pub fn get_total_generated(env: Env) -> i128 {
        env.storage().instance().get(&DataKey::TotalGenerated).unwrap_or(0)
    }

    pub fn get_generator_balance(env: Env, generator: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::GeneratorBalance(generator))
            .unwrap_or(0)
    }
}
