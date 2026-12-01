# Uraan – From Survival to Self-Reliance

Uraan is a confidential, AI-assisted digital empowerment web application designed to support women in Pakistan experiencing financial dependency, economic vulnerability, or difficult household circumstances.

## Core Philosophy

- **Agency First:** Uraan never pressures a woman to leave her home, disclose abuse, or take a specific life decision.
- **Privacy & Data Minimization:** Registration never collects CNIC numbers, exact home addresses, children's names, or photographs. Beneficiaries may use discreet display names and toggle a neutral browser tab title (`Daily Notes & Study`).
- **Human Oversight:** AI recommendations and Uraan Assistant guide learning and small-business readiness, while human administrators review all financial assistance applications, NGO verifications, and appeals.
- **Strict Donor Isolation:** Donors can support aggregated campaigns using a simulated pledge workflow, but never see beneficiary names, locations, applications, or personal circumstances.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons, Recharts
- **Backend:** Express (`server.ts`) with `scrypt` password hashing, HMAC-SHA256 Bearer sessions, RBAC middleware, and atomic JSON store (`./data/uraan-db.json`)
- **AI Engine:** Server-side `@google/genai` SDK (`gemini-4-hydrogen`) for Personalized Empowerment Plans and bilingual English/Urdu Uraan Assistant
- **Production Database Blueprint:** Included in `firebase-blueprint.json` and `firestore.rules`

## Project Structure

```text
├── server.ts                          # Express API server, RBAC, Vite middleware
├── server/
│   ├── ai.ts                          # Gemini 4 Hydrogen empowerment plan & assistant
│   ├── auth.ts                        # scrypt hashing & HMAC session tokens
│   ├── db.ts                          # Atomic JSON persistence & aggregate impact metrics
│   └── seedData.ts                    # Fictional demo dataset + verified PK helplines
├── src/
│   ├── App.tsx                        # Public & role-protected routing
│   ├── context/AuthContext.tsx        # In-memory auth session & Quick Exit handler
│   ├── components/
│   │   ├── Layout.tsx                 # Top bar, sidebar shell, Quick Exit, footer
│   │   └── UraanAssistantDrawer.tsx   # Bilingual English/Urdu AI assistant drawer
│   ├── pages/
│   │   ├── public/                    # Home, About, Courses, Opportunities, Support, Auth
│   │   └── dashboards/                # Beneficiary, Donor, NGO, Admin dashboards
│   └── types/uraan.ts                 # Shared TypeScript domain interfaces
├── firebase-blueprint.json            # Production Firestore schema specification
├── firestore.rules                    # Production Firestore RBAC security rules
└── .env.example                       # Environment variable template
```

## Setup & Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env` (or configure Secrets in AI Studio):
   - `GEMINI_API_KEY`: Required for AI Personalized Empowerment Plans and Uraan Assistant chat.
   - `APP_URL`: Public application URL.
   - `DEMO_MODE`: Set to `"true"` for evaluation demo mode (`"false"` disables demo login buttons).
   - `ADMIN_PASSCODE`: Optional server-side administrator passcode when deploying outside demo mode.

3. **Run in development**
   ```bash
   npm run dev
   ```
   Server listens on `http://localhost:3000`.

4. **Type-check & production build**
   ```bash
   npm run lint
   npm run build
   npm start
   ```

## Demo Access Credentials (Evaluation Mode)

For convenient evaluation, the `/login` page includes a **1-click Demo Role Explorer** (`POST /api/auth/demo-login`) for all four roles when `DEMO_MODE=true`.

You may also sign in manually using the seeded demo accounts (shared demo password: `UraanDemo2026!`):
- **Beneficiary:** `ayesha.demo@uraan.example`
- **Donor:** `donor.demo@uraan.example`
- **NGO Partner (Verified):** `ngo.demo@uraan.example`
- **NGO Partner (Pending Verification):** `umeed.ngo@uraan.example`
- **Administrator (Demo):** `admin.demo@uraan.example`

> **Security Note:** Never ship demo mode accounts or `UraanDemo2026!` into a live production deployment. Set `DEMO_MODE=false`, configure Firebase Auth + Firestore using `firestore.rules`, and manage administrator roles strictly on the server.

## Features Requiring External Credentials or Real-World Partnerships

1. **Google Gemini API (`GEMINI_API_KEY`):** Required on the server for generating Personalized Empowerment Plans and powering Uraan Assistant.
2. **Real Payment Processing:** Donor pledges in this MVP are simulated workflow records (`isSimulated: true`); no payment card data is collected. Production deployment requires integrating a licensed Pakistani payment gateway (e.g., JazzCash, Easypaisa, or Raast/bank merchant API).
3. **Real NGO & Shelter Verification:** Only official public Pakistan helplines (`1043` Punjab Women's Helpline, `1099` Ministry of Human Rights, `15` Police, `1122` Rescue) are seeded as verified public numbers. Local shelters, legal aid centers, and employers marked `Illustrative Sample` or `DEMO DATA` require real-world partnership agreements and administrator verification prior to launch.
4. **External SMS / Email Notifications:** External notifications are disabled by default for beneficiary safety and require explicit user opt-in plus an authenticated messaging provider in production.
5. **Cloud Database Hosting:** This MVP persists state locally in `./data/uraan-db.json` for zero-setup evaluation. Deploy with Cloud Firestore (`firebase-blueprint.json` + `firestore.rules`) for multi-instance production persistence.
