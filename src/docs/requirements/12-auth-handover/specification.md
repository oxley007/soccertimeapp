# Functional Specification: Post-Game Authentication & Handover Gate

## 1. Feature Overview
Intercepts the post-game match completion flow for unauthenticated (guest) users. When a guest coach finishes a match, the system prompts them to authenticate to sync performance metrics to the cloud, presenting native platform-specific OAuth routes alongside standard email/password management sheets. A explicit bypass control allows continued offline sandbox usage.

---

## 2. Core Sub-Requirements

### SR-1: Contextual Authentication Intercept Modal
* **Location**: Triggered within the post-game summary workflow sequence inside `src/app/(tabs)/live.tsx`.
* **Condition**: Active if and only if `auth.currentUser` resolves to `null` or `undefined` when the user taps `"Done & Reset Playground"`.
* **Behavior**: 
  * If the user is already logged in, the gate is completely bypassed, and the match uploads silently to Firestore.
  * If the user is a guest, the modal displays the text: `"Do you want to save player data to the cloud? Please login."`

### SR-2: Platform-Specific Unified OAuth & Credentials Interface
The authentication sheet must render platform-tailored identity provider actions matching user hardware constraints:
* **iOS Environments**:
  * Primary Button: Native Apple Sign-In Integration (`apple.com` OAuth stream)
  * Secondary Button: Email & Password Authentication panel toggle
* **Android Environments**:
  * Primary Button: Native Google Sign-In Integration (`google.com` OAuth stream)
  * Secondary Button: Email & Password Authentication panel toggle
* **Global Configuration Options**:
  * Seamlessly toggleable inline layout container to switch between "Login" and "Create Account / Register" forms.

### SR-3: Persistent Local Guest Bypass
* **Action Element**: Prominent text link button labeled `"Continue without saving to cloud"`.
* **Behavior**: Immediately dismisses the entire authentication modal layer, bypasses remote network synchronization entirely, triggers the playground's state engine soft reset, and keeps player historical metadata exclusively inside local `AsyncStorage`.

### SR-4: Component Form Architecture & Global Reusability
* **Design Strategy**: The core authentication sheet and platform login controls must be isolated from the live match screen loop.
* **Target Storage Placement**: Implemented under a reusable directory structure (e.g., `src/components/auth/GlobalAuthSheet.tsx`).
* **Use Cases**: Built to be summoned via explicit visibility flags or local routers from any protected view in the app (e.g., Monetisation wall, premium feature unlocks, squad settings).

---

## 3. Workflow State Transition Engine

```text
[Taps "Done & Reset Playground"]
               │
               ├─────── (User Logged In) ──────> [Upload to Firestore] ──> [Run Soft Reset]
               │
               └─────── (User is Guest) ────────> [Launch GlobalAuthSheet]
                                                           │
       ┌───────────────────────┬───────────────────────────┴────────────────────────────┐
       ▼                       ▼                                                        ▼
[Native Apple Sign-In]  [Native Google Sign-In]  [Email & Password Form]     ["Continue without saving"]
(iOS Only Engine Rule)  (Android Only Engine)   (Login / Register Selector)  (Offline Guest Bypass)
       │                       │                            │                           │
       └───────────────────────┴─────────────┬──────────────┴───────────────────────────┘
                                             ▼
                                 [Successful Auth Complete]
                                             │
                                             ▼
                               [Syncs Match to Firestore Cloud]
                                             │
                                             ▼
                               [Triggers Live Engine Soft Reset]
```

---

## 4. TDD Verification Targets

### Component Isolation Tests (`src/components/auth/GlobalAuthSheet.test.tsx`)
* Verify Apple Sign-In button renders on iOS platforms and is hidden on Android.
* Verify Google Sign-In button renders on Android platforms and is hidden on iOS.
* Verify input validations for standard registration passes (e.g., invalid email formats, short passwords).
* Verify clicking "Continue without saving" calls the parent dismissal bypass handle.

### Integration Integration Tests (`src/app/(tabs)/live.test.tsx`)
* Assert that a signed-in coach bypasses the auth modal, going directly to cloud sync.
* Assert that an unauthenticated guest coach is blocked by the identity modal checkpoint.
