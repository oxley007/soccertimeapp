# Strongly-Typed Event Schemas

## Objective

Enforce strict compile-time safety and runtime payload integrity across the entire application tracking funnel using explicit TypeScript types, enums, and discriminated unions.

## Technical Specifications

1. **Event Identity Matrix (`GrowthEventName`)**
   Define an explicit enum or type literal restricting event names to a predefined growth-funnel taxonomy:
   - `SCREEN_VIEW` (User lands on a file-based tab router page)
   - `ROTATION_SUGGESTION_REQUESTED` (User triggers the core premium calculation)
   - `MONETISATION_INTERCEPT_SHOWN` (User hits the zero-token wall)
   - `TOKEN_PURCHASE_ATTEMPTED` (User clicks a store pack item)

2. **Strict Property Payloads (`GrowthEventPayloads`)**
   Map each event name strictly to its required tracking parameters:
   - `SCREEN_VIEW`: Must require `{ screenName: 'live_match_center', previousScreen?: string }`
   - `ROTATION_SUGGESTION_REQUESTED`: Must require `{ availableBenchCount: number, activeFieldCount: number, tokenBalanceRemaining: number }`
   - `MONETISATION_INTERCEPT_SHOWN`: Must require `{ interceptTriggerReason: 'zero_balance' }`
   - `TOKEN_PURCHASE_ATTEMPTED`: Must require `{ tierId: 'bundle_10' | 'bundle_50' | 'unlimited_monthly', priceInCents: number }`

3. **Unified Signature**
   The central execution hook or method must implement a signature that forces developer compliance:
   ```typescript
   export function trackEvent<E extends keyof GrowthEventPayloads>(
     eventName: E,
     properties: GrowthEventPayloads[E],
   ): void;
   ```

## Verification & Guardrails

- Compiling the application or running `npm run test` must throw immediate syntax/type errors if an unlisted event name is utilized, or if a required property parameter is omitted.
