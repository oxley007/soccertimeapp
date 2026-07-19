import * as firebaseServices from "../../services/firebaseServices";
import { usePlayerStore } from "../usePlayerStore";

describe("NextSub Store Engine: Match Completion & Post-Game Handover Flow (TDD)", () => {
  const testUserId = "user-test-auth-id";
  const testMatchId = "match-test-uid-999";

  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("U12 Thunder");
    const activeTeams = usePlayerStore.getState().teams;
    if (activeTeams.length > 0) {
      usePlayerStore.getState().setCurrentTeam(activeTeams[0].id);
    }
  });

  it("should gracefully transition match history into player histories, back up to cloud, and execute a soft reset", async () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;

    // 1. Seed the store playground with an active match player state
    store.addPlayer({
      teamId,
      name: "Jordan",
      jerseyNumber: "23",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: { row: "Forward", colIndex: 2 },
    });

    const playerBefore = usePlayerStore.getState().players[0];
    expect(playerBefore.historicalStats.length).toBe(0);

    // Explicitly update match accumulation tracking indicators to simulate match duration
    usePlayerStore.setState({
      liveMatch: {
        activeMatchId: "mock-active-game-id",
        isActive: true,
        elapsedSeconds: 2400, // 40 minutes completed
        currentPeriod: 2,
        intermissionActive: false,
        intermissionElapsedSeconds: 0,
      },
      players: usePlayerStore.getState().players.map((p) => ({
        ...p,
        currentStatus: "onField",
        currentMatchOnFieldMinutes: 35,
        currentMatchAsSubMinutes: 5,
        currentMatchPositionRecords: [
          { position: "Forward", minutesPlayed: 25 },
          { position: "Midfielder", minutesPlayed: 10 },
        ],
      })),
    });

    // ✅ FIXED: Spy on the standalone service function module directly
    const syncSpy = jest
      .spyOn(firebaseServices, "syncMatchToFirebase")
      .mockImplementation(() => Promise.resolve());

    // 2. TRIGGER THE STATE TRANSACTION ENGINE CLOSURE ACTION
    await usePlayerStore
      .getState()
      .completeMatchAndHandover(testUserId, testMatchId);

    // Verification 1: Verify player stats are archived down to historical collection records
    const playersAfter = usePlayerStore.getState().players;
    const playerAfter = playersAfter.find((p) => p.name === "Jordan")!;

    expect(playerAfter.historicalStats.length).toBe(1);
    expect(playerAfter.historicalStats[0]).toEqual({
      matchId: testMatchId,
      totalTimeOnField: 35,
      totalTimeAsSub: 5,
      positionBreakdown: [
        { position: "Forward", minutesPlayed: 25 },
        { position: "Midfielder", minutesPlayed: 10 },
      ],
    });

    // Verification 2: Check remote cloud snapshot synchronization trigger firing with the list parameter
    expect(syncSpy).toHaveBeenCalledTimes(1);
    expect(syncSpy).toHaveBeenCalledWith(
      testUserId,
      testMatchId,
      expect.any(Array),
    );

    // Verification 3: Verify the Live Clock Engine parameters have undergone soft reset
    const liveMatchAfter = usePlayerStore.getState().liveMatch;
    expect(liveMatchAfter.isActive).toBe(false);
    expect(liveMatchAfter.elapsedSeconds).toBe(0);
    expect(liveMatchAfter.currentPeriod).toBe(1);
    expect(liveMatchAfter.intermissionActive).toBe(false);

    // Verification 4: Verify active sandbox field positions are cleared
    expect(playerAfter.pitchCoordinates).toBeNull();
    expect(playerAfter.currentStatus).toBe("sub");
    expect(playerAfter.currentMatchOnFieldMinutes).toBe(0);
    expect(playerAfter.currentMatchAsSubMinutes).toBe(0);
    expect(playerAfter.currentMatchPositionRecords.length).toBe(0);

    // Verification 5: Verify core profile structural integrity is preserved perfectly
    expect(playersAfter.length).toBe(1);
    expect(playerAfter.name).toBe("Jordan");
    expect(playerAfter.teamId).toBe(teamId);

    syncSpy.mockRestore();
  });
});
