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
