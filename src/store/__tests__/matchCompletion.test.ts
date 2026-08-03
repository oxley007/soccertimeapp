import { DatabaseService } from "../../services/databaseService";
import * as firebaseServices from "../../services/firebaseServices";
import { usePlayerStore } from "../usePlayerStore";

// ✅ STEP 1: Mock the unified DatabaseService layer to fully isolate Jest runner memory threads
jest.mock("../../services/databaseService", () => {
  const mockDb = {
    runAsync: jest.fn(() =>
      Promise.resolve({ changes: 1, lastInsertRowId: 1 }),
    ),
    execAsync: jest.fn(() => Promise.resolve()),
    getAllAsync: jest.fn(() => Promise.resolve([])),
  };
  return {
    DatabaseService: {
      getDatabase: jest.fn(() => Promise.resolve(mockDb)),
      executeWriteTransaction: jest.fn(
        async (operation) => await operation(mockDb),
      ),
      safeQueryAll: jest.fn(() => Promise.resolve([])),
    },
  };
});

describe("NextSub Store Engine: Match Completion & Post-Game Handover Flow (TDD)", () => {
  const testUserId = "user-test-auth-id";
  const testMatchId = "match-test-uid-999";

  beforeEach(() => {
    jest.clearAllMocks();
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("U12 Thunder");
    const activeTeams = usePlayerStore.getState().teams;
    if (activeTeams.length > 0) {
      usePlayerStore.getState().setCurrentTeam(activeTeams[0].id);
    }
  });

  it("should gracefully transition match history into local SQLite, back up to cloud, and execute a soft reset", async () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;

    // Seed the store playground with an active match player state
    store.addPlayer({
      teamId,
      name: "Jordan",
      jerseyNumber: "23",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    // Mark the seeded player as attending so the participating collection filters pick them up safely
    const addedPlayer = usePlayerStore.getState().players[0];
    usePlayerStore.getState().togglePlayerAttendance(addedPlayer.id);

    const playerBefore = usePlayerStore.getState().players[0];
    expect(playerBefore.historicalStats.length).toBe(0);

    // Explicitly update match accumulation tracking indicators to simulate match duration & scores
    // Explicitly update match accumulation tracking indicators to simulate match duration & scores
    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: true,
        elapsedSeconds: 2400,
        currentPeriod: 2,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
        homeScore: 3,
        awayScore: 1,
        lastTimestamp: Date.now(),
      },
      players: usePlayerStore.getState().players.map((p) => ({
        ...p,
        currentStatus: "onField",
        isAttending: true, // ✅ FIXED: Force explicit true value to clear database filter loops!
        pitchCoordinates: { row: "Forward", colIndex: 2 },
        currentMatchOnFieldMinutes: 35,
        currentMatchAsSubMinutes: 5,
        currentMatchPositionRecords: [
          { position: "Forward", minutesPlayed: 25 },
          { position: "Midfielder", minutesPlayed: 10 },
        ],
      })),
    });

    // Spy on the standalone service function module directly
    const syncSpy = jest
      .spyOn(firebaseServices, "syncMatchToFirebase")
      .mockImplementation(() => Promise.resolve());

    // Resolve the mocked db target handle instance securely
    const mockDbInstance = await DatabaseService.getDatabase();
    const runAsyncSpy = jest.spyOn(mockDbInstance, "runAsync");

    // 2. TRIGGER THE STATE TRANSACTION ENGINE CLOSURE ACTION
    await usePlayerStore
      .getState()
      .completeMatchAndHandover(testUserId, testMatchId);

    // Verification 1: Verify player historicalStats array is safely UNCOUPLED and clean in Zustand memory
    const playersAfter = usePlayerStore.getState().players;
    const playerAfter = playersAfter.find((p) => p.name === "Jordan")!;
    expect(playerAfter.historicalStats.length).toBe(0);

    // 🎒 Verification 2: Verify the records are saved via our thread-safe asynchronous driver spy maps
    expect(DatabaseService.executeWriteTransaction).toHaveBeenCalledTimes(1);

    // Assert insert query captures your final 3-1 homeScore and awayScore arguments array values
    expect(runAsyncSpy).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO player_match_history"),
      expect.arrayContaining([
        testMatchId,
        playerAfter.id,
        35,
        5,
        expect.any(String),
        3,
        1,
      ]),
    );

    // Verification 3: Check remote cloud snapshot synchronization trigger firing with score parameters
    expect(syncSpy).toHaveBeenCalledTimes(1);
    expect(syncSpy).toHaveBeenCalledWith(
      testUserId,
      testMatchId,
      expect.any(Array),
      3,
      1,
    );

    // Verification 4: Verify the Live Clock Engine parameters have undergone soft reset (including scoreboard parameters)
    const liveMatchAfter = usePlayerStore.getState().liveMatch;
    expect(liveMatchAfter.isActive).toBe(false);
    expect(liveMatchAfter.elapsedSeconds).toBe(0);
    expect(liveMatchAfter.currentPeriod).toBe(1);
    expect(liveMatchAfter.intermissionActive).toBe(false);
    expect(liveMatchAfter.homeScore).toBe(0);
    expect(liveMatchAfter.awayScore).toBe(0);
    expect(liveMatchAfter.lastTimestamp).toBeNull();

    // Verification 5: Verify active sandbox field positions are cleared
    expect(playerAfter.pitchCoordinates).toBeNull();
    expect(playerAfter.currentStatus).toBe("sub");
    expect(playerAfter.currentMatchOnFieldMinutes).toBe(0);
    expect(playerAfter.currentMatchAsSubMinutes).toBe(0);
    expect(playerAfter.currentMatchPositionRecords.length).toBe(0);

    // Verification 6: Verify core profile structural integrity is preserved perfectly
    expect(playersAfter.length).toBe(1);
    expect(playerAfter.name).toBe("Jordan");
    expect(playerAfter.teamId).toBe(teamId);

    syncSpy.mockRestore();
    runAsyncSpy.mockRestore();
  });

  it("should completely wipe the live match state and clean metrics without triggering cloud saves or local history logs", () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;

    // 1. Seed the store playground with active match player state
    store.addPlayer({
      teamId,
      name: "Jordan",
      jerseyNumber: "23",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    // Simulate an ongoing, mid-game state with active score data
    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: true,
        elapsedSeconds: 1200,
        currentPeriod: 1,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
        homeScore: 1,
        awayScore: 0,
        lastTimestamp: Date.now(),
      },
      players: usePlayerStore.getState().players.map((p) => ({
        ...p,
        currentStatus: "onField",
        pitchCoordinates: { row: "Forward", colIndex: 2 },
        currentMatchOnFieldMinutes: 20,
        currentMatchAsSubMinutes: 0,
        currentMatchPositionRecords: [
          { position: "Forward", minutesPlayed: 20 },
        ],
      })),
    });

    // Spy on the Firebase sync function to guarantee it is NEVER called
    const syncSpy = jest
      .spyOn(firebaseServices, "syncMatchToFirebase")
      .mockImplementation(() => Promise.resolve());

    // 2. TRIGGER THE DISCARD / RESET ACTION
    usePlayerStore.getState().resetPlaygroundWithoutSaving();

    const playersAfter = usePlayerStore.getState().players;
    const playerAfter = playersAfter.find((p) => p.name === "Jordan")!;

    // Verification 1: Verify NO historical records were created in memory
    expect(playerAfter.historicalStats.length).toBe(0);

    // Verification 2: Guarantee Firebase cloud synchronization was NEVER triggered
    expect(syncSpy).not.toHaveBeenCalled();

    // Verification 3: Verify the Live Clock Engine has undergone a full reset
    const liveMatchAfter = usePlayerStore.getState().liveMatch;
    expect(liveMatchAfter.isActive).toBe(false);
    expect(liveMatchAfter.elapsedSeconds).toBe(0);
    expect(liveMatchAfter.currentPeriod).toBe(1);
    expect(liveMatchAfter.activeMatchId).toBeNull();
    expect(liveMatchAfter.homeScore).toBe(0);
    expect(liveMatchAfter.awayScore).toBe(0);
    expect(liveMatchAfter.lastTimestamp).toBeNull();

    // Verification 4: Verify playground active fields are safely wiped back to "sub"
    expect(playerAfter.pitchCoordinates).toBeNull();
    expect(playerAfter.currentStatus).toBe("sub");
    expect(playerAfter.currentMatchOnFieldMinutes).toBe(0);
    expect(playerAfter.currentMatchAsSubMinutes).toBe(0);
    expect(playerAfter.currentMatchPositionRecords.length).toBe(0);

    // Verification 5: Verify core team profile structure is fully preserved
    expect(playersAfter.length).toBe(1);
    expect(playerAfter.name).toBe("Jordan");
    expect(playerAfter.teamId).toBe(teamId);

    syncSpy.mockRestore();
  });
});
