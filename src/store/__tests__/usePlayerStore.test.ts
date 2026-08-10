// src/store/__tests__/usePlayerStore.test.ts
import { syncMatchToFirebase } from "../../services/firebaseServices"; // Adjust path if needed
import { RevenueCatService } from "../../services/revenueCatService";
import { CreatePlayerPayload } from "../../types/player";
import { usePlayerStore } from "../usePlayerStore";

const mockSet = jest.fn();
const mockCommit = jest.fn();
const mockBatch = jest.fn(() => ({ set: mockSet, commit: mockCommit }));

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: () => mockBatch(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

// 🌟 NEW SPRINT CONFIGURATION: Stub static RevenueCat service layer safely
jest.mock("../../services/revenueCatService", () => ({
  RevenueCatService: {
    checkPremiumEntitlement: jest.fn(),
    listenToCustomerInfo: jest.fn(() => jest.fn()),
  },
}));

describe("NextSub Roster Store (TDD Cycles)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    // Enforce initial subscription defaults across each test sequence
    usePlayerStore.setState({
      isSubscribed: false,
      expirationTimestamp: null,
      isCheckingSubscription: false,
      tokens: 10,
    });
    jest.clearAllMocks();
  });

  it("should successfully add a valid typed player to the local store list", () => {
    const newPlayer: CreatePlayerPayload = {
      teamId: "team-123",
      name: "Chris Wood",
      jerseyNumber: "9",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    };
    usePlayerStore.getState().addPlayer(newPlayer);
    const updatedPlayersList = usePlayerStore.getState().players;
    expect(updatedPlayersList).toHaveLength(1);
    expect(updatedPlayersList[0]).toMatchObject(newPlayer);
    expect(updatedPlayersList[0].id).toBeDefined();
  });

  it("should accurately update details of an existing registered player profile", () => {
    const initialPlayer: CreatePlayerPayload = {
      teamId: "team-123",
      name: "Liberato Cacace",
      jerseyNumber: "3",
      primaryPosition: "Defender",
      secondaryPositions: [],
      pitchCoordinates: null,
    };
    usePlayerStore.getState().addPlayer(initialPlayer);
    const createdPlayerId = usePlayerStore.getState().players[0].id;
    usePlayerStore.getState().updatePlayer(createdPlayerId, {
      jerseyNumber: "13",
      secondaryPositions: ["Midfielder"],
    });
    const targetPlayer = usePlayerStore
      .getState()
      .players.find((p) => p.id === createdPlayerId);
    expect(targetPlayer?.jerseyNumber).toBe("13");
    expect(targetPlayer?.secondaryPositions).toEqual(["Midfielder"]);
    expect(targetPlayer?.name).toBe("Liberato Cacace");
  });

  it("should delete a selected player cleanly out of the active list state", () => {
    usePlayerStore.getState().addPlayer({
      teamId: "team-123",
      name: "Sarpreet Singh",
      jerseyNumber: "10",
      primaryPosition: "Midfielder",
      secondaryPositions: [],
      pitchCoordinates: null,
    });
    const createdPlayerId = usePlayerStore.getState().players[0].id;
    expect(usePlayerStore.getState().players).toHaveLength(1);
    usePlayerStore.getState().deletePlayer(createdPlayerId);
    expect(usePlayerStore.getState().players).toHaveLength(0);
  });

  it("should bundle the total active data state and trigger a Firestore write execution", async () => {
    usePlayerStore.getState().addPlayer({
      teamId: "team-123",
      name: "Alex Rufer",
      jerseyNumber: "6",
      primaryPosition: "Midfielder",
      secondaryPositions: [],
      pitchCoordinates: null,
    });
    mockCommit.mockResolvedValueOnce(true);
    const activePlayersList = usePlayerStore.getState().players;
    await expect(
      syncMatchToFirebase("test_user_id", "test_match_id", activePlayersList),
    ).resolves.not.toThrow();
    expect(mockBatch).toHaveBeenCalled();
    expect(mockCommit).toHaveBeenCalledTimes(1);
  });

  // =========================================================================
  // 🌟 SPRINT TEST COVERAGE: ENTITLEMENT CRITERIA SEPARATION
  // =========================================================================

  it("should successfully preserve active unexpired premium access via background grace verification passes", async () => {
    const futureExpiry = Date.now() + 3600000; // Unexpired window (+1hr)
    (
      RevenueCatService.checkPremiumEntitlement as jest.Mock
    ).mockResolvedValueOnce({
      isActive: true,
      expirationTimestamp: futureExpiry,
    });

    const accessValid = await usePlayerStore
      .getState()
      .verifySubscriptionGracePeriod();

    expect(accessValid).toBe(true);
    expect(usePlayerStore.getState().isSubscribed).toBe(true);
    expect(usePlayerStore.getState().expirationTimestamp).toBe(futureExpiry);
  });

  it("should instantly downgrade isSubscribed status when verification pass processes an expired time milestone", async () => {
    const historicalExpiry = Date.now() - 5000; // Expired window (-5s)
    (
      RevenueCatService.checkPremiumEntitlement as jest.Mock
    ).mockResolvedValueOnce({
      isActive: true, // Native driver flag may latency report true briefly
      expirationTimestamp: historicalExpiry,
    });

    const accessValid = await usePlayerStore
      .getState()
      .verifySubscriptionGracePeriod();

    expect(accessValid).toBe(false);
    expect(usePlayerStore.getState().isSubscribed).toBe(false);
    expect(usePlayerStore.getState().expirationTimestamp).toBe(
      historicalExpiry,
    );
  });

  it("should enforce hard state safety by forcing false if the remote endpoint errors out while current clock is past cache parameters", async () => {
    const historicalExpiry = Date.now() - 10000;
    // Hydrate store state context with a past expiry value
    usePlayerStore.setState({
      isSubscribed: true,
      expirationTimestamp: historicalExpiry,
    });

    (
      RevenueCatService.checkPremiumEntitlement as jest.Mock
    ).mockRejectedValueOnce(
      new Error("Network connection dropped out natively"),
    );

    const accessValid = await usePlayerStore
      .getState()
      .verifySubscriptionGracePeriod();

    expect(accessValid).toBe(false);
    expect(usePlayerStore.getState().isSubscribed).toBe(false);
  });
});
