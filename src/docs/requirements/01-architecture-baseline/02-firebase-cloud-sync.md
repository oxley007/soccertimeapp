# Firebase Cloud Synchronization Infrastructure

## Objective

Establish a reliable, offline-first cloud synchronization layer using Firebase Firestore to persist and back up user team configurations, player records, and historical match statistics seamlessly without blocking local interactions.

## Technical Specifications

1. **Decoupled Sync Vector (`syncToFirebase`)**
   - Implemented as a state action within `src/store/usePlayerStore.ts`.
   - Accepts active authorization payloads: `syncToFirebase(userId: string, matchId: string): Promise<void>`.
   - Performs shallow payload building to isolate transient timer fields from corrupting production remote documents.

2. **Defensive Storage Isolation**
   - All network mutations must run safely behind asynchronous, non-blocking try-catch wrappers.
   - Core application functions must remain completely operational locally via `AsyncStorage` if network failures or offline conditions occur.

3. **Isolated Testing Boundary**
   - To guarantee rapid, network-free execution loops during local code compilation (`npm run test`), the global driver utilizes `src/__mocks__/firebaseFirestoreMock.ts`.
   - Native Firestore calls are completely stubbed out inside Jest environments, ensuring zero leaking native dependencies or array race conditions.
