# Staylane — Hotel UI & Frontend Workspace

Welcome to the dedicated **Frontend** codebase for the **Staylane** luxury hotel booking platform. This directory is a self-contained frontend application designed with warm neutrals, terracotta accents (`#C85A32`), and the Fraunces + Inter typographic system.

---

## 👥 Contributors

| Contributor | Role | GitHub Profile |
| :--- | :--- | :--- |
| **Nusarat Khan** | **Frontend Lead & UI Designer** (Staylane Hotel UI, User Profile & Verification Hub, Booking & Checkout Flows) | [@Nusaratkhan](https://github.com/Nusaratkhan) |
| **ABITHYA** | **Backend Engineer** (Auth, Supabase, LiteAPI Services & Database Repositories) | [@ABITHYA](https://github.com/ABITHYA) |

---

## 📁 Directory Structure

```text
frontend/
├── public/                     # Static assets (SVGs, icons, logos)
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── auth/signup/        # Signup flow with 6-digit OTP verification
│   │   ├── checkout/           # Booking checkout flow with itemized ₹ INR breakdown
│   │   ├── hotels/             # Hotel discovery & search listing with filter drawers
│   │   │   └── [id]/           # Hotel property showcase & suite selector
│   │   ├── profile/            # Complete User Profile & Verification Hub
│   │   ├── globals.css         # Design tokens, typography & Tailwind imports
│   │   ├── layout.js           # Root layout with UserProvider & responsive Navbar/Footer
│   │   └── page.js             # Editorial landing page with hero search
│   ├── components/             # Reusable UI component library
│   │   ├── home/               # Hero search, curated collections, standards
│   │   ├── hotels/             # Hotel cards, amenity badges, filter drawers
│   │   ├── layout/             # Navbar, Footer, Header, Mobile BottomNav
│   │   ├── profile/            # Profile modular sections (Identity, Contact,
│   │   │                       # Preferences, Saved Travelers, ID Verification,
│   │   │                       # Security/2FA, Bookings, Payment/UPI, Loyalty)
│   │   └── search/             # Location & date search bars
│   ├── context/
│   │   └── UserContext.js      # Global reactive client state with localStorage persistence
│   └── lib/
│       └── data/               # Mock property catalogue and user profile in ₹ INR
├── eslint.config.mjs           # ESLint configuration
├── jsconfig.json               # Path aliases (@/* -> ./src/*)
├── next.config.mjs             # Next.js configuration
├── package.json                # Frontend package dependencies & scripts
├── postcss.config.mjs          # PostCSS & Tailwind CSS setup
└── README.md                   # This documentation
```

---

## 🎨 Key Features & Flows

### 1. User Profile & Verification Hub (`/profile`)
- **Identity Section**: Profile photo with cropper modal, full name, display name, date of birth with derived age calculation, and flexible gender options.
- **Contact Details**: Email and phone with Verified/Unverified badges, interactive 6-digit OTP verification modals with resend countdowns, and backup email.
- **Location & Travel Preferences**: Currency, language, dietary needs, accessibility preferences, and room preferences.
- **Saved Travelers**: Management of travel companions (Name, DOB, Passport) with add/edit/delete to auto-fill checkout.
- **Government ID Verification Card**: Step-by-step document upload (Passport, Driver's License, Aadhaar) + selfie verification with dynamic trust shield badge (`Not Started` → `In Review` → `Verified`).
- **Security & Authentication**: Password change with live strength meter, Two-Factor Authentication (2FA) toggle, active logged-in device management, and secure account deletion modal.
- **Booking History**: Tabbed view for Upcoming, Past, and Cancelled stays with high-res thumbnails, stay dates, and ₹ INR pricing.
- **Saved Payments**: Stored cards (masked `•••• 4242`) and UPI IDs (`user@okhdfcbank`) with quick-add modal.
- **Staylane Loyalty**: "Staylane Club" points balance, tier progress bar (Explorer → Silver → Gold → Platinum), and granular notification toggles.

### 2. Sign Up & Email Verification (`/auth/signup`)
- Seamless email + password signup or Google/Apple single-click OAuth.
- 6-digit OTP auto-advancing verification screen with 30-second resend timer.
- Informative "skip for now" confirmation dialog explaining what features require verified credentials.

### 3. Hotel Search & Property Detail (`/hotels`, `/hotels/[id]`)
- Editorial listings across national (Udaipur, Goa) and international (Kyoto, Oaxaca) destinations.
- Filter drawer for price range, rating, amenities, and room style.
- Full suite selector with amenities list, property policies, and responsive booking bar.

### 4. Checkout Flow (`/checkout`)
- Transparent itemized price breakdown in Indian Rupee (₹ INR).
- Express checkout (Apple Pay / Google Pay / UPI) and card payment forms.
- Synchronized guest details from saved travelers.

---

## 🚀 Running the Frontend Independently

To run this frontend folder on its own:

```bash
# 1. Navigate to the frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

The application will be live at `http://localhost:3000`.

---

## 🛠️ Contributor Notice
This directory contains all the frontend UI components and client-side logic managed by **Nusarat Khan**. Backend APIs and database logic remain isolated in the root backend structure to avoid cross-contributions.
