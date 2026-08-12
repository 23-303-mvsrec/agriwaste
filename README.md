# AgriConnect 🌿🚜
### Decentralized Crop Residue Exchange & Carbon Credit Verification Platform

> **Transforming Agricultural Waste into Clean Energy & Sustainable Wealth**
> AgriConnect bridges the gap between smallholder farmers and industrial biomass consumers to completely eliminate stubble burning, reduce greenhouse gas emissions, and unlock transparent financial rewards through Cardano blockchain-verified carbon credits.

---

## 📋 Table of Contents
1. [Overview & Problem Statement](#-overview--problem-statement)
2. [User Roles & Authorization System](#-user-roles--authorization-system)
3. [Core Platform Features](#-core-platform-features)
4. [End-to-End User Workflows](#-end-to-end-user-workflows)
5. [Cardano Blockchain & Carbon Credit Engine](#-cardano-blockchain--carbon-credit-engine)
6. [AI Crop Analysis & Computer Vision](#-ai-crop-analysis--computer-vision)
7. [Technology Stack](#-technology-stack)
8. [Database Schema & Security (RLS)](#-database-schema--security-rls)
9. [Multilingual Support (i18n)](#-multilingual-support-i18n)
10. [Local Setup & Installation](#-local-setup--installation)
11. [Testing & Quality Assurance](#-testing--quality-assurance)

---

## 🌟 Overview & Problem Statement

Every harvest season, millions of tons of agricultural stubble (paddy straw, wheat stalks, bagasse) are burned openly across rural regions. This causes severe seasonal air pollution, soil degradation, and lost economic value.

**AgriConnect solves this through a digital bioeconomy marketplace:**
- **Farmers** sell crop residue instead of burning it, receiving fair market prices, automated transport cost estimations, and verifiable carbon credit earnings.
- **Industries** (bio-energy plants, paper mills, briquette manufacturers, brick kilns) secure verified local biomass supply chains with real-time moisture, quality, and distance parameters.
- **Panchayats & NGOs** track village-level burning risks, receive satellite/ground fire alerts, and measure regional air quality improvements.
- **Admins** maintain platform integrity, resolve disputes, monitor AI model accuracy, and serve as sole authorized verifiers for issuing Cardano-minted Carbon Credits.

---

## 👥 User Roles & Authorization System

AgriConnect supports five specialized role personas, each with tailored UI interfaces, dashboards, and Row Level Security (RLS) database access rules:

| Role Persona | Primary Responsibilities | Key Dashboard Features |
| :--- | :--- | :--- |
| 👨‍🌾 **Farmer** | List biomass residue, request AI quality scans, view buyer bids, request pickup, mint carbon credits | Active listings overview, AI camera assistant, earnings ledger, Cardano CIP-30 wallet connection, carbon credit certificates |
| 🏭 **Industry / Buyer** | Discover biomass supply, filter by distance/moisture/quantity, issue purchase requests, manage logistics | Interactive GIS map, biomass marketplace, procurement order tracking, carbon offset dashboard |
| 🏛️ **Panchayat** | Prevent local stubble burning, oversee village farm listings, respond to fire alerts | High-risk village monitor, real-time fire alert feed, farmer awareness campaigns, local verification |
| 🤝 **NGO** | Regional environmental analytics, air quality impact assessment, stubble reduction metrics | Regional impact charts, CO₂ offset reports, community engagement metrics, village fire trend maps |
| 🛡️ **Admin** | System health, user verification, fraud prevention, AI accuracy monitoring, carbon credit issuance | User role management, transaction audits, dispute resolution queue, AI performance monitor, **sole carbon credit verification** |

---

## ⚡ Core Platform Features

### 1. 🤖 AI-Powered Crop Residue Analysis
- **Automatic Crop Identification**: Upload photos of harvest waste to automatically recognize paddy straw, wheat straw, sugarcane bagasse, cotton stalks, mustard straw, groundnut shells, or maize stover.
- **Moisture & Quality Grading**: Computer vision algorithms analyze visual texture and moisture levels, rating residue quality from Grade A to C.
- **Quantity & Pricing Estimator**: Automatically calculates estimated weight (metric tons) and suggested market price based on regional demand and moisture penalty rules.

### 2. ⛓️ Cardano Blockchain & Carbon Credit Verification
- **CIP-30 Web3 Wallet Integration**: Connect Cardano wallets (Nami, Eternl, Lace, Flint, Vespr) for decentralized identity verification.
- **Sole Admin Verification Workflow**: To prevent fraud, all carbon credit applications are thoroughly audited by platform Admins before approval.
- **Immutable On-Chain Ledger**: Once verified by an Admin, carbon credit certificates are registered on the Cardano blockchain with cryptographic transaction hashes and verifiable certificate IDs.

### 3. 🗺️ Interactive Biomass Marketplace & GIS Map
- **Spatial Map Visualizer**: View active biomass listings pinned dynamically by GPS coordinates across villages (e.g., Tukkuguda ecosystem).
- **Advanced Filtering**: Filter available biomass by maximum transport radius (km), crop type, moisture threshold (%), price range ($/ton), and availability status.
- **Direct Procurement Requests**: Industries can submit customized supply orders directly to individual farmers or regional aggregated pools.

### 4. 🚨 Panchayat & NGO Fire Prevention System
- **Real-Time Fire Risk Scoring**: Uses weather data, land index, and harvest schedules to calculate stubble burning risk per village.
- **Alert Dispatch & Mitigation**: Instantly alerts local Panchayat leaders to intervene and offer biomass collection services before burning occurs.
- **Environmental Impact Analytics**: Quantifies saved metric tons of CO₂, PM2.5, and PM10 emissions avoided.

### 5. 🛡️ Trust, Credit Score & Anti-Fraud Engine
- **Dynamic Credit Scoring**: Farmers and buyers build dynamic trust scores (300 to 850) based on verified weight accuracy, prompt pickup, and successful transactions.
- **Fraud Queue & Dispute Center**: Admins inspect flagged suspicious listings, weight discrepancies, and user complaints with evidence logs.

---

## 🔄 End-to-End User Workflows

```mermaid
flowchart TD
    subgraph Farmer Workflow
        A[Farmer Uploads Crop Photo] --> B[AI Analyzes Moisture & Tons]
        B --> C[Farmer Publishes Biomass Listing]
    end

    subgraph Industry Workflow
        C --> D[Industry Browses GIS Map & Market]
        D --> E[Industry Submits Purchase Request]
        E --> F[Farmer Accepts Request & Agrees to Terms]
        F --> G[Biomass Pickup & Payment Completed]
    end

    subgraph Blockchain & Verification Workflow
        G --> H[Farmer Requests Carbon Credit]
        H --> I{Admin Reviews Environmental Proof}
        I -- Approved --> J[Cardano Certificate Minted & Hash Generated]
        I -- Rejected --> K[Feedback Returned to User]
    end

    subgraph Panchayat & NGO Workflow
        C -. Prevents Stubble Burning .-> L[Panchayat & NGO Track CO2 Saved]
    end
```

### Detailed Step-by-Step Journeys:

1. **Farmer Listing to Sale:**
   - Farmer logs in via phone/email, opens **List Residue**.
   - Snaps or uploads a photo; AI auto-populates crop type, estimated tons, and moisture.
   - Sets pickup location and price; listing becomes live on the public market.
   - Receives buyer purchase request, reviews pricing & pickup date, and accepts.
   - On physical pickup, status updates to `completed`.

2. **Carbon Credit Issuance:**
   - Farmer or Buyer navigates to **Carbon Credit Verification**.
   - Connects CIP-30 Cardano Wallet (e.g., Nami).
   - Submits completed transaction for credit generation.
   - Platform Admin inspects transaction proofs in the **Admin Carbon Verification** queue.
   - Upon Admin approval, a unique Cardano transaction hash is generated and immutable certificate details are recorded.

3. **Panchayat Stubble Prevention:**
   - Panchayat admin opens **Panchayat Dashboard**.
   - Views village-wise stubble risk heatmaps and pending uncollected crop listings.
   - Dispatches local baling machinery or transport support to high-risk farms to collect stubble before burning deadlines.

---

## 🏗️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, Radix UI primitives, Lucide Icons.
- **State & Data Fetching**: React Query (`@tanstack/react-query`), Context API (Auth, Demo, Wallet).
- **Localization**: `i18next`, `react-i18next` supporting English (`en`), Hindi (`hi`), and Telugu (`te`).
- **Backend & Database**: Supabase (PostgreSQL, Row Level Security, Realtime, Database Triggers).
- **Serverless & AI**: Supabase Edge Functions (Deno TypeScript runtime) for AI crop analysis (`analyze-crop`) and administrative tasks.
- **Blockchain**: Cardano CIP-30 Wallet API, `@emurgo/cardano-serialization-lib-browser`, Cardano Preprod Testnet / Mainnet integration.
- **Testing**: Vitest, React Testing Library, Supabase DB unit tests.

---

## 🔒 Database Schema & Security (RLS)

AgriConnect uses Supabase PostgreSQL with strict **Row Level Security (RLS)** policies to ensure user data isolation and role integrity:

- `profiles`: User information, assigned role (`farmer`, `industry`, `panchayat`, `ngo`, `admin`), phone, location, and credit scores.
- `residue_listings`: Biomass postings including quantity, moisture, location, price, photos, AI confidence, and status (`available`, `reserved`, `sold`, `cancelled`).
- `procurement_requests`: Purchase requests between industries and farmers with status workflow (`pending`, `accepted`, `rejected`, `completed`).
- `carbon_credits`: Carbon credit records with Cardano wallet address, admin verification status (`pending`, `verified`, `rejected`), metric tons offset, and Cardano tx hash.
- `fire_alerts` & `complaints`: Panchayat fire prevention alerts and admin dispute logs.

---

## 🌐 Multilingual Support (i18n)

AgriConnect is fully localized for Indian agricultural ecosystems with real-time language switching:
- 🇬🇧 **English (`en`)**
- 🇮🇳 **Hindi (`hi`)**
- 🇮🇳 **Telugu (`te`)**

Translations are dynamically scoped by domain: `common`, `auth`, `farmer`, `industry`, `admin`, `landing`, and `settings`.

---

## 🚀 Local Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or bun

### Instructions

1. **Clone the repository:**
   ```bash
   git clone https://github.com/cs-techie/agriwaste.git
   cd agriwaste
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   Create a `.env.local` file in the root directory:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start Vite Development Server:**
   ```bash
   npm run dev
   ```
   Access the app at `http://localhost:8080`.

---

## 🧪 Testing & Quality Assurance

Run the automated test suite using Vitest:

```bash
# Run all unit and integration tests
npm test

# Run tests in watch mode
npm run test:watch
```

Test suites cover:
- Cardano verification service & hash generation (`src/test/cardano-verification.test.ts`)
- NGO analytics & environmental metrics (`src/test/ngo-dashboard.test.ts`)
- RLS policy validation & component rendering.

---

## 📄 License & Credits

Built with ❤️ to protect our air, enrich our farmers, and power clean bio-energy transitions.
