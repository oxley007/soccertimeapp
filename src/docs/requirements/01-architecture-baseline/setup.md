1. Project Overview & Core Value Proposition
   NextSub simplifies amateur and youth football (soccer) management by removing the stress of tracking player rotations manually. The core algorithm automates equal-playtime distributions while accommodating real-time match fluctuations, multi-team profiles, weighted position requirements, custom sub-block overrides, gesture-driven tactical changes, and quick-access monetisation.

2. Current Architecture & File Manifest
   The project is built on an Expo React Native TypeScript environment using Zustand for state management, Expo Router for file-based page routing, React Native Gesture Handler paired with Reanimated 3 for native UI thread physics, and Jest / jest-expo for Test-Driven Development (TDD). Local persistence is safely handled via @react-native-async-storage/async-storage.
   📂 File Manifest & Active Architecture Tree
   bash
   src/
   ├── **mocks**/
   │ └── firebaseFirestoreMock.ts # 🟢 NEW: Isolates Firestore network dependencies during Jest specs
   ├── docs/requirements/
   │ └── 01-architecture-baseline/
   │ ├── setup.md
   │ └── 02-firebase-cloud-sync.md # 🟢 NEW: Cloud backup matrix specs
   ├── app/
   │ ├── (tabs)/
   │ │ ├── \_layout.tsx # 📋 Declares global hardware-accelerated sticky footer navigation
   │ │ ├── index.tsx # 📝 Roster Setup Screen (Unified Roster Management workspace)
   │ │ └── live.tsx # ⏱️ Live Match Center Screen (Clock, timeline, & tactical canvas)
   │ └── \_layout.tsx # 🎛️ Root application entry point (Theme, gesture, & splash providers)
   ├── components/
   │ ├── live/
   │ │ ├── LiveMatchHeader.tsx # 🕒 Multi-stepper scoreboard, prominent master clock, & sub timeline
   │ │ ├── NextSubBanner.tsx # 💡 Interactive paid rotation dashboard, shortcut warnings & inline config
   │ │ └── TacticalMatchPitch.tsx # ⚽ Zero-dependency vector field canvas, gesture tokens, & metrics modal
   │ ├── match/
   │ │ ├── MatchMetricsCard.tsx
   │ │ └── MatchSettingsModal.tsx
   │ ├── roster/
   │ │ ├── PlayerCardItem.tsx # 🪪 Expandable accordion list row with attendance checkboxes
   │ │ └── PlayerFormPanel.tsx # ✏️ Profile workspace form running inline or baseline setups
   │ ├── team/
   │ │ ├── TeamChipsSlider.tsx
   │ │ └── TeamWorkspacePanel.tsx
   │ └── ui/
   │ ├── collapsible.tsx
   │ ├── InfoTooltip.tsx
   │ ├── MonetisationStoreModal.tsx # 🛑 Zero-Balance Guard portal & bundle payment checkouts
   │ ├── PositionChip.tsx
   │ ZionWalletWidget.tsx # 🪙 Top floating credit balance & subscription tier indicator
   ├── store/
   │ ├── **tests**/
   │ │ ├── attendance.test.ts # 🟢 NEW: Roster check-in isolation & eligibility test cases
   │ │ ├── dragAndDropPitch.test.ts
   │ │ ├── liveMatchEngine.test.ts # 🟢 UPDATED: Core rotation blocks & strict goalie protection tests
   │ │ ├── matchEngine.test.ts
   │ │ ├── multiTeamAndPriority.test.ts
   │ │ ├── teamCrud.test.ts # 🟢 UPDATED: Passes AsyncStorage mock checks
   │ │ └── tokenWalletLedger.test.ts # 🟢 NEW: Wallet balance deduction, sub gate & refresh tests
   │ └── usePlayerStore.ts # 🟢 UPDATED: Persistent deep positioning & monetisation state engine
   ├── types/
   │ └── player.ts # Contracts: FootballPosition, SubstitutionRecommendation, etc.
   ├── utils/
   │ └── timeFormatter.ts
   └── jest.setup.ts # 🟢 UPDATED: AsyncStorage driver memory mock configuration
