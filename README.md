# ⚡ GreenGrid Stellar

Decentralized clean energy trading infrastructure powered by the [Stellar](https://stellar.org) blockchain and [Soroban](https://soroban.stellar.org) smart contracts.

## Features

| Feature | Description |
|---|---|
| **Energy Generation Tracking** | Prosumers log solar/wind/hydro output; tokens minted 1:1 per kWh |
| **Tokenized Marketplace** | List and discover clean energy tokens with price discovery |
| **Instant P2P Trades** | Direct buyer-seller settlement with no intermediary |
| **Wallet Integration** | [Freighter](https://freighter.app) browser wallet for signing transactions |
| **Automated Settlement** | On-chain batch settlement engine for queued transfers |
| **Community Statistics** | Real-time dashboard with 7-day generation chart by energy source |

## Architecture

```
┌─────────────────┐     HTTP/REST    ┌──────────────────┐
│  React Frontend │ ──────────────── │  Express Backend  │
│  (Vite + Tailwind)                 │  (SQLite + API)  │
└────────┬────────┘                  └──────────────────┘
         │ Freighter
         │ wallet SDK
┌────────▼────────────────────────────────────────────┐
│              Stellar Network (Testnet / Mainnet)     │
│  ┌─────────────────┐  ┌─────────────┐  ┌─────────┐  │
│  │  energy_token   │  │ marketplace │  │settlement│  │
│  │  (Soroban)      │  │  (Soroban)  │  │(Soroban)│  │
│  └─────────────────┘  └─────────────┘  └─────────┘  │
└─────────────────────────────────────────────────────┘
```

## Soroban Smart Contracts

Located in `contracts/` — a Cargo workspace with three contracts:

### `energy_token`
Wraps a Stellar Asset Contract (SAC) and tracks energy generation.

| Function | Description |
|---|---|
| `initialize(admin, token_id)` | Set admin and underlying SAC address |
| `record_generation(generator, kwh, source)` | Mint `kwh` tokens to generator |
| `get_total_generated()` | Total kWh recorded across all generators |
| `get_generator_balance(generator)` | Cumulative kWh for one generator |

### `marketplace`
Peer-to-peer energy listing and instant trade settlement.

| Function | Description |
|---|---|
| `initialize(admin, energy_token, payment_token)` | Bootstrap contract |
| `list_energy(seller, kwh, price_per_kwh)` | Escrow tokens and create listing → returns `listing_id` |
| `buy_energy(buyer, listing_id, kwh)` | Atomically exchange payment for energy tokens |
| `cancel_listing(seller, listing_id)` | Reclaim escrowed tokens |
| `get_listing(listing_id)` | Fetch listing struct |
| `get_active_listings()` | Vector of active listing IDs |

### `settlement`
Batch settlement engine for deferred transfers.

| Function | Description |
|---|---|
| `initialize(admin, token)` | Bootstrap with admin and token |
| `queue_settlement(from, to, amount)` | Escrow funds and create a pending settlement |
| `settle_all(caller)` | Admin-only: drain all pending settlements |
| `get_settlement(id)` | Fetch settlement details |
| `get_total_settled()` | Total value settled |
| `get_pending_count()` | Number of pending settlements |

### Build contracts

```bash
cd contracts
cargo build --target wasm32-unknown-unknown --release
```

Requires the `soroban-cli` and Rust `wasm32-unknown-unknown` target:

```bash
rustup target add wasm32-unknown-unknown
cargo install --locked soroban-cli
```

### Deploy to testnet

```bash
# Fund a deployer account
soroban keys generate deployer --network testnet

# Deploy energy_token contract
soroban contract deploy \
  --wasm target/wasm32-unknown-unknown/release/energy_token.wasm \
  --source deployer \
  --network testnet
```

## Backend API

Express.js REST API with SQLite persistence. Runs on port **4000**.

### `GET /health`
Liveness check.

---

### `GET /api/stats`
Community energy statistics.

**Response:**
```json
{
  "totalGenerated": 12450,
  "totalTraded": 3200,
  "activeProsumers": 47,
  "avgPrice": 0.05,
  "chartData": [
    { "date": "2026-06-04", "solar": 300, "wind": 120, "hydro": 80 }
  ]
}
```

---

### `POST /api/generation`
Record energy generation.

**Body:**
```json
{ "generator": "GXXX...", "kwh": 150, "source": "solar" }
```
`source` must be `"solar"`, `"wind"`, or `"hydro"`.

---

### `GET /api/generation?generator=GXXX&limit=50`
List generation records. Both query params optional.

---

### `GET /api/listings`
All active energy listings.

**Response:**
```json
[
  { "id": 1, "seller": "GXXX...", "kwh": 100, "pricePerKwh": 0.05, "source": "solar", "createdAt": "..." }
]
```

---

### `POST /api/listings`
Create a new listing.

**Body:**
```json
{ "seller": "GXXX...", "kwh": 100, "pricePerKwh": 0.05, "source": "solar" }
```

---

### `POST /api/listings/:id/buy`
Purchase (part of) a listing.

**Body:**
```json
{ "kwh": 50, "buyer": "GYYY..." }
```

## Frontend

React + TypeScript SPA served at port **3000** (Docker) or **3000** (dev).

| Tab | Content |
|---|---|
| Dashboard | Live community stats, 7-day generation chart |
| Marketplace | Browse/buy listings, post your own energy for sale |
| Generate | Record energy production and mint tokens |

Connect your **Freighter** wallet to sign transactions.

## Quick Start

### Docker (recommended)

```bash
docker compose up --build
```

Frontend → http://localhost:3000

### Local development

**Backend:**
```bash
cd backend
npm install
npm run dev        # port 4000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev        # port 3000, proxies /api → :4000
```

**Contracts** (requires Rust + soroban-cli):
```bash
cd contracts
cargo build --target wasm32-unknown-unknown --release
```

## Project Structure

```
GreenGrid-Stellar/
├── contracts/                  # Soroban smart contracts (Rust)
│   ├── Cargo.toml              # Workspace
│   ├── energy_token/           # Generation tracking + token minting
│   ├── marketplace/            # P2P energy trading
│   └── settlement/             # Batch settlement engine
├── backend/                    # REST API (Node.js / Express)
│   ├── src/
│   │   ├── index.js
│   │   ├── db.js               # SQLite schema + connection
│   │   └── routes/
│   │       ├── stats.js
│   │       ├── generation.js
│   │       └── listings.js
│   └── Dockerfile
├── frontend/                   # React SPA (Vite + Tailwind)
│   ├── src/
│   │   ├── App.tsx
│   │   ├── api/client.ts
│   │   ├── store/wallet.ts     # Zustand wallet state
│   │   └── components/
│   │       ├── WalletButton.tsx
│   │       ├── EnergyStats.tsx
│   │       ├── Marketplace.tsx
│   │       └── GenerationForm.tsx
│   ├── nginx.conf
│   └── Dockerfile
└── docker-compose.yml
```

## Tech Stack

- **Blockchain:** Stellar · Soroban (Rust smart contracts)
- **Wallet:** Freighter (`@stellar/freighter-api`)
- **Frontend:** React 18 · TypeScript · Vite · Tailwind CSS · Recharts · Zustand
- **Backend:** Node.js · Express · better-sqlite3
- **Infrastructure:** Docker · nginx
