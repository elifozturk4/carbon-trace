//! Carbon Trace puan kontratı.
//! Puan yalnızca sunucu (admin) ve kullanıcı birlikte onaylarsa yazılır.
#![no_std]

use soroban_sdk::{contract, contracterror, contractimpl, contracttype, Address, BytesN, Env};

#[contracttype]
#[derive(Clone, Copy)]
pub enum Activity {
    BikeToWork,
    Recycle,
    PlantTree,
    PublicTransport,
}

#[contracttype]
#[derive(Clone, Default, Debug, PartialEq)]
pub struct Stats {
    pub points: u32,
    pub count: u32,
}

#[contracttype]
pub enum Key {
    Admin,
    Stats(Address),
    Proof(BytesN<32>),
}

#[contracterror]
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Error {
    PhotoAlreadyUsed = 1,
}

// Ledger sayısı (~5 sn): 30 günün altına düşünce 90 güne uzat.
const DAY: u32 = 17_280;

#[contract]
pub struct Points;

#[contractimpl]
impl Points {
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&Key::Admin, &admin);
    }

    /// `proof`: onaylanan fotoğrafın SHA-256 özeti. Aynı fotoğraf ikinci kez puan vermez.
    pub fn record(env: Env, user: Address, activity: Activity, proof: BytesN<32>) -> Result<Stats, Error> {
        let admin: Address = env.storage().instance().get(&Key::Admin).unwrap();
        admin.require_auth();
        user.require_auth();

        let store = env.storage().persistent();
        let proof_key = Key::Proof(proof);
        if store.has(&proof_key) {
            return Err(Error::PhotoAlreadyUsed);
        }
        store.set(&proof_key, &true);

        // Puanı istemci değil kontrat belirler.
        let earned = match activity {
            Activity::BikeToWork => 50,
            Activity::Recycle => 30,
            Activity::PlantTree => 100,
            Activity::PublicTransport => 25,
        };
        let stats_key = Key::Stats(user);
        let mut stats: Stats = store.get(&stats_key).unwrap_or_default();
        stats.points += earned;
        stats.count += 1;
        store.set(&stats_key, &stats);

        for key in [&proof_key, &stats_key] {
            store.extend_ttl(key, 30 * DAY, 90 * DAY);
        }
        env.storage().instance().extend_ttl(30 * DAY, 90 * DAY);
        Ok(stats)
    }

    pub fn stats(env: Env, user: Address) -> Stats {
        env.storage().persistent().get(&Key::Stats(user)).unwrap_or_default()
    }
}

#[cfg(test)]
mod test;
