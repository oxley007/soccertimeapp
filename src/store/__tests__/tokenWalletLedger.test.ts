import { usePlayerStore } from "../usePlayerStore";

// ✨ Added Firebase Mock needed for store calculation sub-routines
jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

describe("Option A: Token Wallet Ledger Engine (TDD)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
  });

  it("should initialize a new setup with 10 free tokens and subscription inactive", () => {
    const state = usePlayerStore.getState();
    expect(state.tokens).toBe(10);
    expect(state.isSubscribed).toBe(false);
  });

  it("should deduct exactly one token on demand if user has no subscription", () => {
    const store = usePlayerStore.getState();
    const success = store.deductToken();

    expect(success).toBe(true);
    expect(usePlayerStore.getState().tokens).toBe(9);
  });

  it("should completely bypass token deduction if an unlimited subscription is active", () => {
    const store = usePlayerStore.getState();
    store.toggleSubscription(true);

    const success = store.deductToken();
    expect(success).toBe(true);
    expect(usePlayerStore.getState().tokens).toBe(10); // Balance remains untouched
  });

  it("should enforce a hard-stop Zero-Balance Guard when tokens hit 0", () => {
    const store = usePlayerStore.getState();

    // Simulate burning down tokens to zero
    for (let i = 0; i < 10; i++) {
      store.deductToken();
    }

    expect(usePlayerStore.getState().tokens).toBe(0);

    // 11th call must fail the balance check guard condition
    const finalAttempt = store.deductToken();
    expect(finalAttempt).toBe(false);
  });

  it("should increment token counts accurately upon purchasing bundles", () => {
    const store = usePlayerStore.getState();
    store.purchaseTokens(10); // Buy a 10-pack bundle

    expect(usePlayerStore.getState().tokens).toBe(20);
  });

  // ✨ NEW: Paid Recommendation Gateway Tests
  describe("Paid Substitution Recommendation Gateway", () => {
    let teamId: string;

    beforeEach(() => {
      // 1️⃣ Seed an active team profile context cleanly
      usePlayerStore.getState().addTeam("Test FC");
      const activeTeam = usePlayerStore.getState().teams[0];
      teamId = activeTeam.id;
      usePlayerStore.getState().setCurrentTeam(teamId);

      // 2️⃣ Setup 1 OnField player and 1 Bench player to feed the math engine pool
      usePlayerStore.getState().addPlayer({
        teamId,
        name: "On-Field Star",
        jerseyNumber: "10",
        primaryPosition: "Midfielder",
        secondaryPositions: [],
        pitchCoordinates: null, // assigned below via proper store handler
      });

      usePlayerStore.getState().addPlayer({
        teamId,
        name: "Bench Asset",
        jerseyNumber: "14",
        primaryPosition: "Midfielder",
        secondaryPositions: [],
        pitchCoordinates: null,
      });

      // Sync coordinate status assignments manually for test accuracy
      const roster = usePlayerStore.getState().players;
      usePlayerStore.getState().assignPlayerToCoordinate(roster[0].id, {
        row: "Midfielder",
        colIndex: 3,
      });
    });

    it("should charge exactly 1 token and return data when a free tier user requests suggestions", () => {
      const store = usePlayerStore.getState();
      expect(store.tokens).toBe(10); // Starts at default balance

      const result = store.requestPaidSubstitutionRecommendation();

      expect(result.success).toBe(true);
      expect(result.data).not.toBeNull();
      expect(usePlayerStore.getState().tokens).toBe(9); // Token deducted cleanly!
    });

    it("should block request and return null when token balance hits 0", () => {
      const store = usePlayerStore.getState();

      // Burn down the free credits down to absolute zero
      for (let i = 0; i < 10; i++) {
        store.deductToken();
      }
      expect(usePlayerStore.getState().tokens).toBe(0);

      // Trigger the paid gate wrapper loop
      const blockedResult = store.requestPaidSubstitutionRecommendation();

      style: expect(blockedResult.success).toBe(false);
      expect(blockedResult.data).toBeNull(); // Hard stop guard activated!
    });

    it("should bypass token deduction completely but return full math data when user is subscribed", () => {
      const store = usePlayerStore.getState();
      store.toggleSubscription(true); // Premium Active

      const premiumResult = store.requestPaidSubstitutionRecommendation();

      expect(premiumResult.success).toBe(true);
      expect(premiumResult.data).not.toBeNull();
      expect(usePlayerStore.getState().tokens).toBe(10); // Balance stays completely untouched!
    });
  });
});
