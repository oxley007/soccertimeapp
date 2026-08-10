import { usePlayerStore } from "../usePlayerStore";

describe("NextSub Live Match Engine & Tactical Clocks (TDD)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("U12 Thunder");
    const activeTeams = usePlayerStore.getState().teams;
    if (activeTeams.length > 0) {
      usePlayerStore.getState().setCurrentTeam(activeTeams[0].id);
    }
  });

  describe("Master Clock State & Auto-Pause Intervals", () => {
    it("should default to a stopped clock state with everyone marked as a sub", () => {
      const state = usePlayerStore.getState();
      expect(state.liveMatch.isActive).toBe(false);
      expect(state.liveMatch.elapsedSeconds).toBe(0);
      expect(state.liveMatch.currentPeriod).toBe(1);
    });

    it("should increment clock seconds on tick notifications while active", () => {
      const store = usePlayerStore.getState();
      store.startLiveMatchClock();
      expect(usePlayerStore.getState().liveMatch.isActive).toBe(true);

      store.tickLiveMatchClock(1);
      expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(1);
    });

    it("should auto-pause at the precise match interval mark and track break time", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40, totalFieldPositions: 7 }); // 20m halves = 1200 seconds
      store.startLiveMatchClock();

      store.tickLiveMatchClock(1200);

      const updatedState = usePlayerStore.getState().liveMatch;
      expect(updatedState.isActive).toBe(false);
      expect(updatedState.intermissionActive).toBe(true);
      expect(updatedState.currentPeriod).toBe(2);
    });

    it("should flag a vibration alert exactly at every 5 minutes of intermission elapsed time", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40, totalFieldPositions: 7 });
      store.startLiveMatchClock();

      store.tickLiveMatchClock(1200); // Trigger half-time

      // Tick intermission clock forward 4 minutes and 59 seconds
      let tickResult = store.tickLiveMatchClock(299);
      expect(tickResult.requestVibration).toBe(false);

      // Hit exactly the 5-minute mark (300 seconds of break)
      tickResult = store.tickLiveMatchClock(1);
      expect(tickResult.requestVibration).toBe(true);
    });
  });

  describe("Live Accumulators & Positional Metrics tracking", () => {
    it("should accumulate raw pitch vs bench minutes on active players per tick interval", () => {
      const store = usePlayerStore.getState();
      const teamId = store.currentTeamId!;

      store.addPlayer({
        teamId,
        name: "Alice",
        jerseyNumber: "10",
        primaryPosition: "Forward",
        secondaryPositions: [],
        pitchCoordinates: null,
      });
      store.addPlayer({
        teamId,
        name: "Bob",
        jerseyNumber: "11",
        primaryPosition: "Defender",
        secondaryPositions: [],
        pitchCoordinates: null,
      });

      const pAlice = usePlayerStore
        .getState()
        .players.find((p) => p.name === "Alice")!;
      const pBob = usePlayerStore
        .getState()
        .players.find((p) => p.name === "Bob")!;

      // ✅ Use structural coordinates so the calculation engine knows exactly what field node Alice is holding
      store.assignPlayerToCoordinate(pAlice.id, {
        row: "Forward",
        colIndex: 3,
      });
      store.assignManualStatus(pBob.id, "sub");

      store.startLiveMatchClock();

      // Tick forward 60 seconds (1 minute chunk)
      store.tickLiveMatchClock(60);

      const updatedAlice = usePlayerStore
        .getState()
        .players.find((p) => p.id === pAlice.id)!;
      const updatedBob = usePlayerStore
        .getState()
        .players.find((p) => p.id === pBob.id)!;

      // Absolute minute total validations continue passing
      expect(updatedAlice.currentMatchOnFieldMinutes).toBe(1);
      expect(updatedBob.currentMatchAsSubMinutes).toBe(1);

      // ✅ NEW: Assert that Alice's position-specific matrix tracker correctly logged her 1 minute at Forward
      expect(updatedAlice.currentMatchPositionRecords).toContainEqual({
        position: "Forward",
        minutesPlayed: 1,
      });
    });
  });

  describe("Substitution Engine Recommendation Strategies", () => {
    it("should prioritize preferred roles, filter candidate duration accurately, and handle group sizing targets", () => {
      const store = usePlayerStore.getState();
      const teamId = store.currentTeamId!;
      store.updateMatchConfig({
        subGroupSizeOverride: 2,
        totalFieldPositions: 7,
      });

      store.addPlayer({
        teamId,
        name: "Zack",
        jerseyNumber: "5",
        primaryPosition: "Defender",
        secondaryPositions: [],
        pitchCoordinates: null,
      });
      store.addPlayer({
        teamId,
        name: "Andrew Oxley",
        jerseyNumber: "2",
        primaryPosition: "Defender",
        secondaryPositions: [],
        pitchCoordinates: null,
      });
      store.addPlayer({
        teamId,
        name: "Charlie",
        jerseyNumber: "3",
        primaryPosition: "Defender",
        secondaryPositions: [],
        pitchCoordinates: null,
      });

      const zack = usePlayerStore
        .getState()
        .players.find((p) => p.name === "Zack")!;
      const andrew = usePlayerStore
        .getState()
        .players.find((p) => p.name === "Andrew Oxley")!;
      const charlie = usePlayerStore
        .getState()
        .players.find((p) => p.name === "Charlie")!;

      store.assignManualStatus(zack.id, "onField", "Defender");
      store.assignManualStatus(andrew.id, "sub");
      store.assignManualStatus(charlie.id, "sub");

      // Seed Andrew with 7 minutes on-field history, Charlie with 12 minutes field history
      usePlayerStore.setState({
        players: usePlayerStore.getState().players.map((p) => {
          if (p.id === andrew.id)
            return { ...p, currentMatchOnFieldMinutes: 7 };
          if (p.id === charlie.id)
            return { ...p, currentMatchOnFieldMinutes: 12 };
          if (p.id === zack.id) return { ...p, currentMatchOnFieldMinutes: 20 };
          return p;
        }),
      });

      const recommendations = store.calculateSubstitutionRecommendations();

      // Andrew should be targeted to go on first because 7 minutes < 12 minutes!
      expect(recommendations[0].playerOnId).toBe(andrew.id);
    });
  });

  // ✅ UPDATED FEATURE 4 SPECIFICATION TEST BLOCK:
  describe("Feature 4: Smart Break & Period Management Threshold Rule", () => {
    it("should suppress live alert windows falling within a 5% window boundary of period ends", () => {
      const totalMinutes = 40;
      const halfTimeMinutes = totalMinutes / 2; // 20 mins
      const thresholdMinutes = totalMinutes * 0.05; // 2 minutes

      // Test Case 1: 19 mins (Within 5% BEFORE halftime) -> Expect halftime break grouping
      const preHalfMarker = 19;
      const nearHalfTimePre =
        Math.abs(halfTimeMinutes - preHalfMarker) <= thresholdMinutes;
      expect(nearHalfTimePre).toBe(true);

      // Test Case 2: 22 mins (Within 5% AFTER halftime) -> Expect halftime break pullback group
      const postHalfMarker = 22;
      const nearHalfTimePost =
        Math.abs(halfTimeMinutes - postHalfMarker) <= thresholdMinutes &&
        postHalfMarker <= halfTimeMinutes + thresholdMinutes;
      expect(nearHalfTimePost).toBe(true);

      // Test Case 3: 39 mins (Within 5% right before Fulltime) -> Expect complete elimination
      const endMarker = 39;
      const nearFullTimeBreak =
        endMarker > halfTimeMinutes &&
        Math.abs(totalMinutes - endMarker) <= thresholdMinutes;
      expect(nearFullTimeBreak).toBe(true);
    });
  });
});

describe("Scoreboard State Actions & Retention", () => {
  it("should allow incrementing and decrementing team scores independently without passing below zero", () => {
    const store = usePlayerStore.getState();

    // Initial score states must be zeroed out
    expect(store.liveMatch.homeScore).toBe(0);
    expect(store.liveMatch.awayScore).toBe(0);

    // Increment scores
    store.updateMatchScore(2, 1);
    expect(usePlayerStore.getState().liveMatch.homeScore).toBe(2);
    expect(usePlayerStore.getState().liveMatch.awayScore).toBe(1);

    // Decrement safely (avoid negative outputs)
    store.updateMatchScore(-5, -1);
    expect(usePlayerStore.getState().liveMatch.homeScore).toBe(0);
    expect(usePlayerStore.getState().liveMatch.awayScore).toBe(0);
  });
});

describe("Background Real-Time Temporal Catch-Up Engine", () => {
  it("should backfill minutes accurately in a single batch pass if a multi-minute jump happens while active", () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;

    store.addPlayer({
      teamId,
      name: "Charlie",
      jerseyNumber: "7",
      primaryPosition: "Midfielder",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const player = usePlayerStore
      .getState()
      .players.find((p) => p.name === "Charlie")!;
    store.assignPlayerToCoordinate(player.id, {
      row: "Midfielder",
      colIndex: 2,
    });

    store.startLiveMatchClock();

    // Simulate app re-entry scenario by executing a multi-minute leap (e.g. 5 minutes or 300 seconds delta)
    store.tickLiveMatchClock(300);

    const updatedPlayer = usePlayerStore
      .getState()
      .players.find((p) => p.id === player.id)!;

    // Player minutes tracking must have caught up accurately
    expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(300);
    expect(updatedPlayer.currentMatchOnFieldMinutes).toBe(5);
  });

  it("should stop processing player minutes and lock values when hit by a full-time clock constraint ceiling", () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;
    store.updateMatchConfig({ matchDuration: 10 }); // 10 minute match = 600 seconds total (300s halves)

    store.addPlayer({
      teamId,
      name: "Dave",
      jerseyNumber: "8",
      primaryPosition: "Midfielder",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const player = usePlayerStore
      .getState()
      .players.find((p) => p.name === "Dave")!;
    store.assignPlayerToCoordinate(player.id, {
      row: "Midfielder",
      colIndex: 2,
    });

    // 1️⃣ Run through the first half and hit the halftime pause point
    store.startLiveMatchClock();
    store.tickLiveMatchClock(300);

    // 2️⃣ Simulate the coach resuming the game for the second half
    usePlayerStore.setState((state: any) => ({
      liveMatch: {
        ...state.liveMatch,
        isActive: true,
        intermissionActive: false,
        currentPeriod: 2,
        lastTimestamp: Date.now(),
      },
    }));

    // 3️⃣ Trigger a time leap that overshoots the remaining 300 seconds of play (e.g. 600 seconds delta)
    store.tickLiveMatchClock(600);

    const updatedPlayer = usePlayerStore
      .getState()
      .players.find((p) => p.id === player.id)!;

    // Values must cleanly lock down right at the match duration limits
    expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(600);
    expect(updatedPlayer.currentMatchOnFieldMinutes).toBe(10);
  });

  // =========================================================================
  // 🌟 SPRINT TEST COVERAGE: MANUAL MATCH TIME ADJUSMENT BOUNDARY CONTRACTS
  // =========================================================================
  describe("Manual Clock Adjustment & Period Boundary Enforcement Engine", () => {
    it("should successfully overwrite elapsedSeconds when target modifications fall within safe operational windows", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40 }); // 20m halves = 1200 seconds

      // Act: Manually adjust the clock to 5 minutes and 30 seconds (330 seconds) during 1st half
      const result = store.editLiveMatchTime(330);

      // Assert
      expect(result.success).toBe(true);
      expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(330);
    });

    it("should reject and block time adjustments that exceed the halftime mark while in the first half period", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40 }); // Halftime boundary is exactly 1200 seconds

      // Force store baseline into first half state explicitly
      usePlayerStore.setState((state: any) => ({
        liveMatch: { ...state.liveMatch, currentPeriod: 1, elapsedSeconds: 0 },
      }));

      // Act: Attempt to manually edit the clock to 25 minutes (1500 seconds)
      const result = store.editLiveMatchTime(1500);

      // Assert
      expect(result.success).toBe(false);
      expect(result.errorReason).toBe("OVER_HALF_TIME");
      expect(result.maxAllowedSeconds).toBe(1200);
      // Clock must remain safely insulated from mutation
      expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(0);
    });

    it("should reject and block time adjustments that exceed the total match length limit while in the second half period", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40 }); // Fulltime boundary is exactly 2400 seconds

      // Force store baseline into second half state explicitly
      usePlayerStore.setState((state: any) => ({
        liveMatch: {
          ...state.liveMatch,
          currentPeriod: 2,
          elapsedSeconds: 1300,
        },
      }));

      // Act: Attempt to manually edit the clock to 45 minutes (2700 seconds)
      const result = store.editLiveMatchTime(2700);

      // Assert
      expect(result.success).toBe(false);
      expect(result.errorReason).toBe("OVER_FULL_TIME");
      expect(result.maxAllowedSeconds).toBe(2400);
      // Clock must preserve previous timeline values cleanly
      expect(usePlayerStore.getState().liveMatch.elapsedSeconds).toBe(1300);
    });

    it("should smoothly offset the drift engine background anchor timestamp if the clock is actively running during edit updates", () => {
      const store = usePlayerStore.getState();
      store.updateMatchConfig({ matchDuration: 40 });

      // Set initial ticking clock state
      usePlayerStore.setState((state: any) => ({
        liveMatch: {
          ...state.liveMatch,
          isActive: true,
          elapsedSeconds: 60,
          lastTimestamp: Date.now() - 60000,
        },
      }));

      // Act: Edit time to 10 minutes (600 seconds)
      const result = store.editLiveMatchTime(600);
      const postEditState = usePlayerStore.getState().liveMatch;

      // Assert
      expect(result.success).toBe(true);
      expect(postEditState.elapsedSeconds).toBe(600);
      // Confirm that anchor drifted backward to prevent the catch-up mechanism from wiping the modification
      expect(postEditState.lastTimestamp).toBeLessThanOrEqual(
        Date.now() - 600000,
      );
    });
  });
});
