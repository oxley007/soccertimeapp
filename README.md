# NextSub ⚽

NextSub is a high-performance, test-driven iPad and iOS mobile application built with React Native and Expo. It removes the administrative cognitive load from amateur and youth football (soccer) coaches by automating equal-playtime distributions.

Equipped with a zero-dependency mathematical vector pitch layout grid, a smart period-suppression engine, and a secure credit-wallet monetization framework, NextSub guarantees structural game equity while maintaining real-time tactical flexibility.

---

## 🚀 Core Value Proposition & Engine Math

- **Equal-Playtime Automation:** The core rotation engine distributes on-field minutes equally among attending squad assets, dynamically recalibrating runtimes against live match tickers.
- **Playtime Equity Guard:** Substitutions strictly enforce developmental equity. A bench asset will only be recommended to sub-on if their current total playtime is strictly less than or equal to the on-field player being replaced.
- **Intelligent Shortfall Intercepts:** When bench assets hold more runtime than field assets, the rotation engine halts to protect equity, surfaces a dashboard alert, and calculates the exact asset shortfall.
- **Two-Way 5% Boundary Suppression:** Sub notifications are intelligently grouped under a single "Halftime Break" marker if they occur within 5% before/after the whistle, or completely eliminated if they fall within the final 5% match threshold right before full-time.
- **Positional Role Hierarchy Optimization:** When a player is flagged to sub-off, the engine tracks their exact current position zone and queries the bench using a strict capability hierarchy. It targets players with matching primary preferred positions first, falls back to checked secondary positions next, and defaults to wider outfield assets only as a last resort.
- **Goalkeeper Enclave Isolation:** To protect the specialized nature of the goalkeeper position, the rotation engine segregates the goal box completely. Outfield assets are blocked from rotating into the goalie slot, and designated goalkeepers are prevented from accidentally swapping into outfield positions.

---

## 🛠️ Tech Stack & Technical Infrastructure

- **Framework:** Expo React Native (TypeScript Core) running SDK 56 layout environments.
- **Routing:** File-based navigation architecture driven by `Expo Router`.
- **State Architecture:** Persistent client state orchestration powered by `Zustand`, partialized via `@react-native-async-storage/async-storage` for auto-hydration across reboots.
- **Physics & Gestures:** Native UI thread kinematics managed by `React Native Gesture Handler` and `Reanimated 3`.
- **Vector Engine:** Scalable layout grid using high-performance pointer containment rules (`pointerEvents="none"`) inside a standard 4×7 cell mesh matrix.
- **Test-Driven Development (TDD):** Automated terminal unit checks built with `Jest` and `jest-expo`.

---

## 📂 Architecture Tree & File Manifest

```text
src/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx      # Global sticky footer navigation layout wrapper
│   │   ├── index.tsx        # Setup Workspace Screen (Roster, multi-team profiles & settings)
│   │   └── live.tsx         # Live Match Center (Master clock, timeline & vector canvas pitch)
│   └── _layout.tsx          # Application entry engine (Gesture & hydration providers)
├── components/
│   ├── live/
│   │   ├── LiveMatchHeader.tsx     # Match timeline, multi-stepper scoreboards & master clock
│   │   ├── NextSubBanner.tsx       # Paid rotation dashboard, shortfall warnings & inline config
│   │   └── TacticalMatchPitch.tsx  # Pure stylesheet vector half-pitch matrix & gesture nodes
│   ├── match/
│   │   ├── MatchMetricsCard.tsx
│   │   └── MatchSettingsModal.tsx  # Dropdown configuration drawer for match formats
│   ├── roster/
│   │   ├── PlayerCardItem.tsx      # Expandable accordion roster row with isolated checkboxes
│   │   └── PlayerFormPanel.tsx     # Profile CRUD input editor panel running inline or at baseline
│   ├── team/
│   │   ├── TeamChipsSlider.tsx
│   │   └── TeamWorkspacePanel.tsx
│   └── ui/
│       ├── MonetisationStoreModal.tsx # Zero-Balance Guard payment gateway portal
│       ├── PositionChip.tsx
│       └── TokenWalletWidget.tsx      # Floating credit balance and premium tier indicator
├── store/
│   ├── __tests__/                 # 🧪 41-Spec Automated TDD Framework Suite
│   │   ├── attendance.test.ts     # Attendance eligibility isolation logic checks
│   │   ├── dragAndDropPitch.test.ts # Mathematical layout gesture coordinate drops
│   │   ├── liveMatchEngine.test.ts  # 5% suppression rules & minute-tick minute trackers
│   │   ├── tokenWalletLedger.test.ts # Zero-Balance guards & premium sub bypass conditions
│   │   └── teamCrud.test.ts       # Team persistence array cascading deletions
│   └── usePlayerStore.ts          # Central Zustand state engine & data partialization maps
└── types/
    └── player.ts                  # Shared strict TypeScript interface configurations
```

---

## 🪙 Monetization Ledger & Gate Assets

NextSub includes a commercial ledger system managed by the client state configuration layer:

1.  **Free Tier Starter Bundle:** Users default to 10 free translation tokens upon registration.
2.  **Pay-Per-Click Deductions:** Accessing premium assets (expanding "Suggest Next Rotation Block" or running the paid "Recalculate Suggestions" button) deducts exactly 1 token from the wallet ledger balance.
3.  **Zero-Balance Guard:** If wallet tokens equal 0, a hard-stop modal intercepts further actions, blocking layout updates and prompting a checkout sheet ($2.99 for 10 tokens, $9.99 for 50 tokens).
4.  **Unlimited Pro Pass Bypass:** Activating a premium membership pass ($4.99/mo) sets `isSubscribed: true`, allowing the user to bypass token deductions entirely while keeping their wallet balance untouched.

---

## ⌨️ Developer Execution & Terminal Commands

### 1. Project Initialization

Install all local dependency packages using legacy peer resolution modes to handle native version matching:

```bash
npm install --legacy-peer-deps
```

### 2. Execution of Automated TDD Test Suite (Jest)

Run all 8 test suites and 41 test specs concurrently inside the terminal workspace environment:

```bash
npm test
```

To run Jest in active file watching mode while coding new features:

```bash
npm test -- --watch
```

### 3. Launch Development Server (iOS Simulator)

Boot up your virtual devices and clear local bundler build caches cleanly:

```bash
npx expo start -c --ios
```

_Tip: If the Expo bundler is already running in your terminal shell window, press `i` to trigger the automatic iOS simulator launch sequence._

### 4. Stop Virtual Environments

Instantly kill all virtual device background instances on your Mac workstation:

```bash
killall Simulator
```
