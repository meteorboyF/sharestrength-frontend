# ShareStrength — Frontend

**Independence, supported.** ShareStrength connects people with disabilities (PWD) to verified **HelpMates** (caregivers) for everyday tasks, with secure messaging, live task tracking, emergency SOS and built-in accessibility tools.

This repository contains the standalone **React frontend**. It runs fully in the browser in **demo mode** (no backend needed), and can be pointed at the Laravel API from [ShareStrength-SL](https://github.com/meteorboyF/ShareStrength-SL) for production.

- 🌐 Live demo: **https://sharestrength.vercel.app**
- 📚 Project documentation: [Sharestrength_Docs](https://github.com/meteorboyF/Sharestrength_Docs)

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

### Demo accounts

On the login page, pick one of the **one-click demo accounts**, or sign in manually (password `password123` for all):

| Role | Email | What to try |
|------|-------|-------------|
| Person with Disability | `user@sharestrength.demo` | Post a task, hire an applicant, pay & review, SOS, trusted contacts, marketplace |
| HelpMate | `helper@sharestrength.demo` | Accept offers, start/pause/finish tasks with the live timer, apply to tasks, earnings |
| Admin | `admin@sharestrength.demo` | Verify/suspend users & HelpMates, payments, reviews, resources, SOS alerts |

The floating **Demo** button (bottom-left) switches between roles instantly and can **reset the demo data**.

---

## Features

**For people with disabilities**
- Post tasks with skill category, urgency and hourly rate
- Review applicants, hire, message, and **direct-hire** a HelpMate from their profile
- Live elapsed-time tracking of in-progress tasks
- Confirm payments and leave star reviews
- Spending analytics (monthly, per HelpMate, per task)
- **Emergency SOS** — 3-second cancellable countdown, alerts trusted contacts and the active HelpMate with live location
- Trusted contacts management (primary contact, add/remove)

**For HelpMates**
- Browse and apply to open tasks; accept direct offers
- Start / pause / resume / complete with a live timer — payment is calculated automatically (rounded up to the nearest half hour)
- Earnings dashboard and application status tracking

**For admins**
- User & HelpMate verification and suspension
- Payment, review and resource management (upload audio/video/image resources)
- SOS alert monitor with resolve action, task pipeline overview

**Everyone**
- Real-time style messaging with unread badges
- In-app notifications (applications, hires, payments, reviews, SOS)
- Assistive-technology marketplace with persistent cart and checkout
- Resource library (sign-language videos, audiobooks, tutorials)
- Donation flow with live financial-transparency chart
- Smart assistant chatbot with voice input and spoken replies

**Accessibility**
- Adjustable text size, high-contrast mode
- Text-to-speech: read page/selection aloud, click-to-read
- Voice navigation and eye-tracking modes
- Keyboard focus indicators, skip link, reduced-motion support, ARIA labels

---

## Architecture

```
src/
├── App.jsx                 # Routes + role-based route guards
├── demo/
│   ├── config.js           # DEMO_MODE switch
│   ├── seed.js             # Sample data (mirrors the Laravel seeders)
│   └── mockServer.js       # In-browser mock of /api/v1 (axios adapter, persisted to localStorage)
├── services/
│   ├── api.js              # Axios client — uses the mock adapter in demo mode
│   └── authService.js      # Login/register/logout + role home routing
├── components/             # Shared UI (Navbar, Chatbot, SOSButton, NotificationBell, DemoBar, …)
├── pages/                  # Screens for PWD users, HelpMates and admins
└── context/CartContext.jsx # Marketplace cart (persisted)
```

The mock server implements the same endpoints and response shapes as `backend/routes/api.php`, so the UI code is identical in demo and live mode.

### Connecting to the real backend

Create `.env.local`:

```bash
VITE_API_MODE=live
VITE_API_BASE_URL=https://your-backend.example.com/api/v1
```

---

## Deployment (Vercel)

The repo includes `vercel.json` (Vite preset + SPA rewrites). Import the repository in Vercel, or run:

```bash
npx vercel --prod
```

No environment variables are required for demo mode.

## Tech stack

React 19 · Vite 7 · React Router 7 · Tailwind CSS 3 · Chart.js · Lucide icons · Axios
