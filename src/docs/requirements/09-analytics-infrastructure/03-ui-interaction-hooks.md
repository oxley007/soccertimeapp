# UI Interaction Hooks & Integration

## Objective

Wire the strongly-typed analytics layer directly into the React Native layout tree, hooks, and modal triggers to capture user lifecycle, conversion engagement, and monetization friction without degrading rendering performance.

## Technical Specifications

1. **Screen Lifecycle Tracking (`SCREEN_VIEW`)**
   Integrate tracking into the Expo Router file-based ecosystem using standard React lifecycle hooks inside `src/app/(tabs)/live.tsx`:
   - Fire a `SCREEN_VIEW` event immediately upon component mount or focus change.
   - Required Payload: `{ screenName: 'live_match_center' }`.

2. **Premium Feature Engagement (`ROTATION_SUGGESTION_REQUESTED`)**
   Intercept the user interaction loop inside the `NextSubBanner.tsx` component:
   - Extract current values directly from `src/store/usePlayerStore.ts` (e.g., total active assets on field, total assets sitting on the bench).
   - Fire the event the exact millisecond the user taps "Suggest Next Rotation Block" or "Recalculate & Refresh Suggestions".
   - Required Payload: `{ availableBenchCount: number, activeFieldCount: number, tokenBalanceRemaining: number }`.

3. **Paywall Friction Tracking (`MONETISATION_INTERCEPT_SHOWN` & `TOKEN_PURCHASE_ATTEMPTED`)**
   Instrument the monetization store wrapper inside `src/components/ui/MonetisationStoreModal.tsx`:
   - Fire `MONETISATION_INTERCEPT_SHOWN` as soon as the modal mounts due to a zero-token rejection pass. Required Payload: `{ interceptTriggerReason: 'zero_balance' }`.
   - Fire `TOKEN_PURCHASE_ATTEMPTED` when the user selects a coin package option. Required Payload: `{ tierId: 'bundle_10' | 'bundle_50' | 'unlimited_monthly', priceInCents: number }`.

4. **Non-Blocking Telemetry execution**
   - All analytics function calls across the UI layer must execute asynchronously.
   - Telemetry event parsing must never block the main React Native UI interaction thread, layout paint frames, or state setter updates.

## Verification & Guardrails

- Enforce isolated component unit testing via Jest and React Native Testing Library. Component tests must spy on the central analytics wrapper, verifying that clicking standard UI interaction vectors fires the exact corresponding event payload mapping.
