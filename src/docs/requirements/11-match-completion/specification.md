# Functional Specification: Match Completion & Post-Game Handover Flow

## 1. Feature Overview

Provides full lifecycle closure for a live match when the countdown timer reaches zero. This feature secures player performance metadata, synchronizes match analytics, displays an execution summary modal, backs up data to the cloud, and executes a soft reset on the live playground engine.

---

## 2. Core Sub-Requirements

### SR-1: Completion Trigger UI

- **Location**: `src/app/(tabs)/live.tsx`
- **Condition**: Active when match countdown timer equals `00:00` or its configured end-state.
- **Component**: Primary CTA button rendered as `"Finish Game"`.
- **Behavior**:
  - Only visible when the active match timeline finishes.
  - Blocks secondary mid-game timeline controls (e.g., pause, sub-triggers).

### SR-2: Analytics Telemetry Checkpoint

- **Location**: `src/services/analytics.ts`
- **Trigger**: Immediate on-tap execution of the `"Finish Game"` CTA.
- **Payload Structure**:
  ```typescript
  type MatchCompletedTelemetry = {
    matchId: string;
    totalDurationMinutes: number;
    playerCount: number;
    timestamp: number;
  };
  ```
- **Execution**: Asynchronous, non-blocking fire-and-forget call to the Amplitude Service wrapper.

### SR-3: Post-Game Overview Dashboard

- **Location**: Overlay/Modal container inside `src/app/(tabs)/live.tsx`.
- **Visibility**: Launches automatically upon successful analytics dispatch.
- **Data Fields**:
  - **Individual Player Minutage**: Total minutes on pitch per active profile.
  - **Position Heatmap Records**: Chronological list of positions occupied by each player.
- **Controls**: Dismiss button labeled `"Done & Reset Playground"`.

### SR-4: Remote Cloud Backup

- **Location**: Hooked to the `"Done & Reset Playground"` dismissal action.
- **Action**: Dispatches the existing `syncToFirebase` action inside `src/store/usePlayerStore.ts`.
- **Target Destination**: Remote Firebase Firestore match historical collection.
- **Error Handling**: Fallback to local `AsyncStorage` persistence if network latency or disconnection occurs.

### SR-5: Live Engine Soft Reset

- **Location**: Execution cascade following the cloud sync trigger.
- **State Modifications**:
  - **Reset**: Flush active match clock parameters, active match timelines, and active pitch coordinates back to `0` or `null`.
  - **Preserve**: Keep all core multi-team CRUD roster configurations, player profile databases, and underlying app settings intact.
- **Routing**: Gracefully maintain focus on the live tab or redirect to the ready state.

---

## 3. State Management Lifecycle Interchanges

```text
[Timer Hits 00:00]
       │
       ▼
[Displays "Finish Game" Button]
       │
       ▼ (On Tap)
[Fires Amplitude Analytics]
       │
       ▼
[Launches Overview Modal (Minutage/Positions)]
       │
       ▼ (On Dismiss)
[Executes store.syncToFirebase()]
       │
       ▼
[Runs Soft Reset] -> (Clears Live State / Keeps Rosters)
```

---

## 4. TDD Verification Targets

### Component Isolation Tests (`src/app/(tabs)/live.test.tsx`)

- Verify `"Finish Game"` CTA does not render during an active, running countdown match.
- Verify `"Finish Game"` CTA dynamically renders when the match timer hits zero.
- Verify tapping the button renders the Post-Game Overview modal container.

### State Store Integration Tests (`src/store/usePlayerStore.test.ts`)

- Spy on `syncToFirebase` to confirm execution upon modal closing.
- Assert that the active match slice returns to the initialized sandbox state post-flow.
- Assert that the historical player profile collections remain unmutated post-flow.
  EOF
