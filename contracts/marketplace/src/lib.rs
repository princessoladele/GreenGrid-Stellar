#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, token, Address, Env, Map, Vec,
};

#[contracttype]
#[derive(Clone)]
pub struct Listing {
    pub seller: Address,
    pub kwh: i128,
    pub price_per_kwh: i128, // in stroops
    pub active: bool,
}

#[contracttype]
pub enum DataKey {
    Admin,
    EnergyToken,
    PaymentToken,
    NextId,
    Listing(u64),
    ActiveListings,
}

#[contract]
pub struct MarketplaceContract;

#[contractimpl]
impl MarketplaceContract {
    pub fn initialize(
        env: Env,
        admin: Address,
        energy_token: Address,
        payment_token: Address,
    ) {
        if env.storage().instance().has(&DataKey::Admin) {
            panic!("already initialized");
        }
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage().instance().set(&DataKey::EnergyToken, &energy_token);
        env.storage().instance().set(&DataKey::PaymentToken, &payment_token);
        env.storage().instance().set(&DataKey::NextId, &1_u64);
        let empty: Vec<u64> = Vec::new(&env);
        env.storage().instance().set(&DataKey::ActiveListings, &empty);
    }

    /// Seller posts energy tokens for sale
    pub fn list_energy(env: Env, seller: Address, kwh: i128, price_per_kwh: i128) -> u64 {
        seller.require_auth();
        assert!(kwh > 0 && price_per_kwh > 0, "invalid listing");

        let energy_token: Address = env.storage().instance().get(&DataKey::EnergyToken).unwrap();
        token::Client::new(&env, &energy_token).transfer(
            &seller,
            &env.current_contract_address(),
            &kwh,
        );

        let id: u64 = env.storage().instance().get(&DataKey::NextId).unwrap();
        env.storage().instance().set(&DataKey::NextId, &(id + 1));

        let listing = Listing { seller: seller.clone(), kwh, price_per_kwh, active: true };
        env.storage().persistent().set(&DataKey::Listing(id), &listing);

        let mut active: Vec<u64> = env.storage().instance().get(&DataKey::ActiveListings).unwrap();
        active.push_back(id);
        env.storage().instance().set(&DataKey::ActiveListings, &active);

        env.events().publish((symbol_short!("listed"),), (id, seller, kwh, price_per_kwh));
        id
    }

    /// Buyer purchases a listing - instant P2P settlement
    pub fn buy_energy(env: Env, buyer: Address, listing_id: u64, kwh: i128) {
        buyer.require_auth();

        let mut listing: Listing = env
            .storage()
            .persistent()
            .get(&DataKey::Listing(listing_id))
            .expect("listing not found");
        assert!(listing.active, "listing not active");
        assert!(kwh <= listing.kwh, "insufficient energy in listing");

        let total_cost = kwh * listing.price_per_kwh;
        let payment_token: Address = env.storage().instance().get(&DataKey::PaymentToken).unwrap();
        let energy_token: Address = env.storage().instance().get(&DataKey::EnergyToken).unwrap();

        // Transfer payment from buyer to seller
        token::Client::new(&env, &payment_token).transfer(&buyer, &listing.seller, &total_cost);
        // Transfer energy tokens from contract to buyer
        token::Client::new(&env, &energy_token).transfer(
            &env.current_contract_address(),
            &buyer,
            &kwh,
        );

        listing.kwh -= kwh;
        if listing.kwh == 0 {
            listing.active = false;
            Self::remove_active(&env, listing_id);
        }
        env.storage().persistent().set(&DataKey::Listing(listing_id), &listing);

        env.events()
            .publish((symbol_short!("traded"),), (listing_id, buyer, kwh, total_cost));
    }

    pub fn cancel_listing(env: Env, seller: Address, listing_id: u64) {
        seller.require_auth();
        let mut listing: Listing = env
            .storage()
            .persistent()
            .get(&DataKey::Listing(listing_id))
            .expect("listing not found");
        assert!(listing.active, "not active");
        assert!(listing.seller == seller, "not owner");

        let energy_token: Address = env.storage().instance().get(&DataKey::EnergyToken).unwrap();
        token::Client::new(&env, &energy_token).transfer(
            &env.current_contract_address(),
            &seller,
            &listing.kwh,
        );

        listing.active = false;
        env.storage().persistent().set(&DataKey::Listing(listing_id), &listing);
        Self::remove_active(&env, listing_id);
    }

    pub fn get_listing(env: Env, listing_id: u64) -> Listing {
        env.storage().persistent().get(&DataKey::Listing(listing_id)).expect("not found")
    }

    pub fn get_active_listings(env: Env) -> Vec<u64> {
        env.storage().instance().get(&DataKey::ActiveListings).unwrap_or(Vec::new(&env))
    }

    fn remove_active(env: &Env, listing_id: u64) {
        let active: Vec<u64> = env.storage().instance().get(&DataKey::ActiveListings).unwrap();
        let mut new_active: Vec<u64> = Vec::new(env);
        for id in active.iter() {
            if id != listing_id {
                new_active.push_back(id);
            }
        }
        env.storage().instance().set(&DataKey::ActiveListings, &new_active);
    }
}
