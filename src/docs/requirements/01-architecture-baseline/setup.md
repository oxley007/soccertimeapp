1. Project Overview & Core Value Proposition
   NextSub simplifies amateur and youth football (soccer) management by removing the stress of tracking player rotations manually. The core algorithm automates equal-playtime distributions while accommodating real-time match fluctuations, multi-team profiles, weighted position requirements, custom sub-block overrides, gesture-driven tactical changes, deep telemetry event streams, quick-access monetization, and real-time offline-first Firebase cloud backups.

2. Current Architecture & File Manifest
   The project is built on an Expo React Native TypeScript environment using Zustand for state management, Expo Router for file-based page routing, React Native Gesture Handler paired with Reanimated 3 for native UI thread physics, and Jest / jest-expo / React Native Testing Library for Test-Driven Development (TDD).
   Product telemetry data streams asynchronously into an isolated Amplitude service layer, while user profiles, rosters, and statistics securely replicate to a Firebase Firestore database. Local persistence and offline persistent hydration are safely handled via @react-native-async-storage/async-storage.

   📂 File Manifest & Active Architecture Tree

   ```text
   src/
   ├── __mocks__/
   │   └── firebaseFirestoreMock.ts      # 🟢 Isolates third-party Firestore network dependencies during Jest specs
   ├── app/
   │   ├── (tabs)/
   │   │   ├── __tests__/
   │   │   │   └── liveComponentHandover.test.tsx # 🟢 Passes full-time checkpoints and auth modal triggers
   │   │   ├── _layout.tsx               # 📋 Declares global hardware-accelerated sticky footer navigation
   │   │   ├── index.tsx                 # 📝 Roster Setup Screen (Unified Roster Management workspace)
   │   │   └── live.tsx                  # ⏱️ Live Match Center Screen (Decoupled layout container loading hooks)
   │   ├── index.tsx                     # 🔀 Root Router traffic controller (Handles automatic tab redirects)
   │   └── _layout.tsx                   # 🎛️ Root application entry point (Theme, gesture, & splash providers)
   ├── components/
   │   ├── live/
   │   │   ├── DraggablePlayerToken.tsx  # 🏃 Memoised high-performance token kinematics (Isolates clock-tick re-renders)
   │   │   ├── LiveMatchHeader.tsx       # 🕒 Multi-stepper scoreboard, prominent master clock, & sub timeline scroll
   │   │   ├── MatchSettingsAccordion.tsx # ⚙️ Extracted accordion panel handling rotation group configurations
   │   │   ├── NextSubBanner.tsx         # 💡 Interactive paid rotation dashboard with short-pool warning metrics
   │   │   ├── PlayerMetricsEditModal.tsx # 📊 Decoupled tactical editing panel calculating percentage charts
   │   │   └── TacticalMatchPitch.tsx    # ⚽ High-performance container mapping vector fields and player placements
   │   ├── match/
   │   │   ├── MatchMetricsCard.tsx
   │   │   ├── MatchSettingsModal.tsx    # ⚙️ Slide parameters overlay (Durations, active formats, group sizes)
   │   │   └── PostGameSummaryModal.tsx  # 📊 Decoupled modal tracking match statistics breakdowns
   │   ├── roster/
   │   │   ├── PlayerCardItem.tsx        # 🪪 Expandable accordion list row with attendance checkboxes
   │   │   └── PlayerFormPanel.tsx       # ✏️ Profile workspace form running inline or baseline setups
   │   ├── team/
   │   │   ├── TeamChipsSlider.tsx
   │   │   └── TeamWorkspacePanel.tsx
   │   └── ui/
   │       ├── collapsible.tsx
   │       ├── InfoTooltip.tsx
   │       ├── MonetisationStoreModal.tsx # 🛑 Zero-Balance Guard paywall intercept & bundle purchase drawer
   │       ├── PositionChip.tsx           # 🎯 Memoised action selector node styled with active theme colors
   │       └── TokenWalletWidget.tsx      # 🪙 Top floating credit balance & subscription tier indicator
   ├── docs/
   │   └── requirements/                  # 📚 Full specification markdown requirements pool
   ├── hooks/
   │   └── useLiveMatchTimer.ts          # ⏱️ Isolated timer hook controlling background intervals
   ├── services/                          # 📊 Decoupled telemetry tracking infrastructure
   │   ├── analytics.ts                  # 🟢 Production-grade, non-blocking telemetry service wrapper
   │   ├── firebase.ts                   # 🔥 Production client SDK initialization profile
   │   └── firebaseServices.ts           # ☁️ Decoupled transactional batch processing service writer
   ├── store/
   │   ├── __tests__/                     # 🧪 Comprehensive 46-spec Test-Driven Development suites
   │   ├── slices/                        # 🍕 Modularised domain state partitions
   │   │   ├── createLiveMatchSlice.ts
   │   │   ├── createMatchConfigSlice.ts
   │   │   ├── createMonetisationSlice.ts
   │   │   └── createRosterSlice.ts
   │   ├── usePlayerStore.ts             # 🎛️ Slim root store composition orchestrator loading domain slices
   │   └── utils/                         # 🧮 Pure mathematical engine calculation helper utilities
   │       ├── clockHelpers.ts
   │       └── substitutionHelpers.ts
   ├── types/
   │   └── player.ts                     # Contracts: FootballPosition, SubstitutionRecommendation, etc.
   ├── utils/
   │   └── timeFormatter.ts              # 🧮 Enhanced tabular parsing with fallback safety constraints
   └── jest.setup.ts                     # 🎛️ Global driver memory mock configuration
   ```
