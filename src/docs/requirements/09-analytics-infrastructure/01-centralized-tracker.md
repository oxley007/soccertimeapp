# Analytics Tracker Abstraction Layer

## Objective

Build a scalable, type-safe telemetry wrapper (`src/services/analytics.ts`) that decouples individual component UI logic from any third-party analytics provider vendor SDKs.

## Technical Specifications

1. **Zero Raw Leakage:** Raw analytics library functions (e.g., Amplitude, Mixpanel, Firebase) must never be imported directly inside UI screens or components. All data must stream exclusively through this abstraction wrapper.
2. **Type-Safe Payloads:** Define a explicit typescript contract for all valid event names and enforce parameter schemas depending on the specific event triggered.
3. **Execution Verification:** Write a Jest test suite inside `src/utils/__tests__/analytics.test.ts` verifying that event formatting parameters match expectations before transmission.

## Targeted Interaction Vectors

- **Screen View:** Trace when the user moves into `src/app/(tabs)/live.tsx`.
- **Primary Conversion Trigger:** Trace when a user unlocks or views premium rotation suggestions via `NextSubBanner.tsx`.
- **Payment Intercept:** Trace when a zero-balance state launches the `MonetisationStoreModal.tsx`.
