import { usePlayerStore } from "../usePlayerStore";

describe("NextSub Match Rotation Engine Math (TDD Cycles)", () => {
  const activeTeamMockId = "test-team-math";

  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("Math Verification FC");
    // Force active team setting
    usePlayerStore
      .getState()
      .setCurrentTeam(usePlayerStore.getState().teams[0].id);
  });

  const seedPlayersCount = (count: number) => {
    const activeTeamId =
      usePlayerStore.getState().currentTeamId || activeTeamMockId;
    for (let i = 0; i < count; i++) {
      usePlayerStore.getState().addPlayer({
        teamId: activeTeamId,
        name: `Player ${i}`,
        jerseyNumber: `${i + 1}`, // Wrapped in string interpolation backticks to resolve type errors
        primaryPosition: "Midfielder",
        secondaryPositions: [],
        pitchCoordinates: null,
      });
    }
  };

  it("should calculate precise equal outfield playtime when Goalie is INCLUDED in rotation math", () => {
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 50,
      totalFieldPositions: 5,
      includeGoalie: true,
    });
    seedPlayersCount(10);

    const targetMinutes = usePlayerStore.getState().calculateTargetPlaytime();
    expect(targetMinutes).toBe(25);
  });

  it("should calculate precise playtime when Goalie is EXCLUDED (Fixed on pitch for 100% of match)", () => {
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 50,
      totalFieldPositions: 6,
      includeGoalie: false,
    });
    seedPlayersCount(11);

    const targetMinutes = usePlayerStore.getState().calculateTargetPlaytime();
    expect(targetMinutes).toBe(25);
  });

  it("should safeguard against division by zero errors if roster count matches or falls below field sizes", () => {
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 40,
      totalFieldPositions: 7,
      includeGoalie: true,
    });
    seedPlayersCount(5);

    const targetMinutes = usePlayerStore.getState().calculateTargetPlaytime();
    expect(targetMinutes).toBe(40);
  });

  describe("Sub Group Optimization Logic", () => {
    it("should recommend a group size of 1 when the bench has exactly 1 player to keep game flow smooth", () => {
      usePlayerStore
        .getState()
        .updateMatchConfig({ totalFieldPositions: 7, includeGoalie: true });
      seedPlayersCount(8);

      expect(usePlayerStore.getState().suggestedSubGroupSize()).toBe(1);
    });

    it("should group substitutions in blocks of 2 or 3 when the bench size is large to minimize match disruptions", () => {
      usePlayerStore
        .getState()
        .updateMatchConfig({ totalFieldPositions: 7, includeGoalie: true });
      seedPlayersCount(12);
      expect(usePlayerStore.getState().suggestedSubGroupSize()).toBe(2);

      usePlayerStore.getState().resetStore();
      usePlayerStore.getState().addTeam("Math Verification FC 2");
      usePlayerStore
        .getState()
        .setCurrentTeam(usePlayerStore.getState().teams[0].id);
      usePlayerStore
        .getState()
        .updateMatchConfig({ totalFieldPositions: 7, includeGoalie: true });
      seedPlayersCount(14);
      expect(usePlayerStore.getState().suggestedSubGroupSize()).toBe(3);
    });
  });

  it("should dynamically update playtime calculations when match duration and field size are modified", () => {
    // Scenario: Change game to a 60-minute match, 9v9 format (9 field positions), goalie excluded.
    // 13 total players present (1 Goalie + 12 Outfield players rotating across 8 outfield spots).
    // Math: (60 mins * 8 outfield spots) / 12 outfield players = 40 minutes each.
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 60,
      totalFieldPositions: 9,
      includeGoalie: false,
    });
    seedPlayersCount(13);

    const targetMinutes = usePlayerStore.getState().calculateTargetPlaytime();
    expect(targetMinutes).toBe(40);
  });

  it("should respect a manual user override for sub-group blocks over the default automated calculation", () => {
    // Scenario: Massive bench would naturally trigger an automated recommendation of 3 players per sub window.
    // Rule: If the coach sets a manual configuration override to exactly 1, the engine must return 1.
    usePlayerStore.getState().updateMatchConfig({
      totalFieldPositions: 7,
      includeGoalie: true,
      subGroupSizeOverride: 1, // Manual override activated
    });
    seedPlayersCount(14); // 7 on bench (would default to 3)

    expect(usePlayerStore.getState().suggestedSubGroupSize()).toBe(1);
  });

  it("should fall back onto the smart calculation default if the sub-group size override parameter is explicitly set back to null (Auto mode)", () => {
    // Scenario: Reverting the override setting back to null.
    usePlayerStore.getState().updateMatchConfig({
      totalFieldPositions: 7,
      includeGoalie: true,
      subGroupSizeOverride: null, // Auto-mode active
    });
    seedPlayersCount(14);

    expect(usePlayerStore.getState().suggestedSubGroupSize()).toBe(3); // Falls back smoothly to smart default
  });

  describe("Rotation Timestamp Frequency Math", () => {
    it("should calculate precise rotation intervals when a bench is present", () => {
      // Scenario: 40-minute match, 7v7 format (6 outfield positions), goalie excluded.
      // 8 total players present (1 goalie + 7 outfielders). This means 6 on pitch, 1 on bench.
      // Total player rotations needed to give everyone equal time: 7 windows.
      // Math: 40 minutes / 7 rotation periods = 6 minutes per window.
      usePlayerStore.getState().updateMatchConfig({
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: false,
      });
      seedPlayersCount(8);

      const interval = usePlayerStore.getState().calculateRotationInterval();
      expect(interval).toBeCloseTo(6, 2);
    });

    it("should return 0 or game duration safely if there is no bench to prevent division-by-zero errors", () => {
      // Scenario: 7 field spots, but only 6 players showed up. No one can ever be subbed off.
      usePlayerStore.getState().updateMatchConfig({
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: true,
      });
      seedPlayersCount(6);

      const interval = usePlayerStore.getState().calculateRotationInterval();
      expect(interval).toBe(40); // Baseline default is total duration (no sub windows open)
    });
  });

  it("should scale the rotation interval proportionally when swapping multiple players at a time (e.g., in pairs)", () => {
    // Scenario: 40-minute match, 7v7 format (7 positions), goalie included in math.
    // 11 total players present (7 on pitch, 4 on bench).
    // Single sub interval would be: 40 mins / 11 players = 3.63 mins per sub.
    // Forced Multi-Sub Override: Coach forces sub block size to exactly Pairs (2).
    // Math: (40 mins / 11 players) * 2 players = 7 minutes between windows.
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 40,
      totalFieldPositions: 7,
      includeGoalie: true,
      subGroupSizeOverride: 2, // Forced pairs mode active
    });
    seedPlayersCount(11);

    const interval = usePlayerStore.getState().calculateRotationInterval();
    expect(interval).toBeCloseTo(7, 2);
  });

  it("should scale the rotation interval proportionally when swapping four players at a time (Quads)", () => {
    // Scenario: 40-minute match, 7v7 format (7 positions), goalie included in math.
    // 11 total players present (7 on pitch, 4 on bench).
    // Forced Multi-Sub Override: Coach forces sub block size to exactly Quads (4).
    // Math: (40 mins / 11 players) * 4 players = 145 minutes between windows.
    usePlayerStore.getState().updateMatchConfig({
      matchDuration: 40,
      totalFieldPositions: 7,
      includeGoalie: true,
      subGroupSizeOverride: 4, // Forced quads mode active
    });
    seedPlayersCount(11);

    const interval = usePlayerStore.getState().calculateRotationInterval();
    expect(interval).toBeCloseTo(15, 2);
  });

  describe("Match Engine - Rotation Interval Preview Selector", () => {
    beforeEach(() => {
      // Reset Zustand store slice parameter bounds to structural base values
      const store = usePlayerStore.getState();
      store.resetStore();
    });

    it("should calculate correct mathematical preview intervals without mutating live store configuration profiles", () => {
      const store = usePlayerStore.getState();

      // 1. Establish structural mock data parameters matching a 7v7 game format profile
      store.updateMatchConfig({
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: false, // 6 rotating outfield field spots
        subGroupSizeOverride: null, // Default Auto engine metrics
      });

      // 2. Inject 8 squad roster members into the current team context workspace
      // (6 field positions rotating + 2 bench substitutes = 8 active participants)
      usePlayerStore.setState({
        currentTeamId: "team-test-123",
        players: Array.from({ length: 8 }, (_, i) => ({
          id: `player-${i}`,
          teamId: "team-test-123",
          name: `Player ${i}`,
          jerseyNumber: `${i}`,
          currentStatus: "sub",
          isAttending: true,
          primaryPosition: "Midfielder",
          secondaryPositions: [],
          currentMatchOnFieldMinutes: 0,
          currentMatchAsSubMinutes: 0,
          currentMatchPositionRecords: [],
          historicalStats: [],
          pitchCoordinates: null,
          createdAt: Date.now(),
        })),
      });

      // 3. Test Scenario A: Validate "Auto" calculation tracking metrics (forcedSize = null)
      // (40 mins / 7 rotating player pool) * 1 auto subgroup size = 5.71 mins -> Math.round -> 6 mins
      const autoPreviewResult = store.calculateRotationIntervalForPreview(null);
      expect(autoPreviewResult).toBe(6);

      // 4. Test Scenario B: Validate explicit "Pairs" strategy preview simulation bounds (forcedSize = 2)
      // (40 mins / 7 rotating player pool) * 2 subgroup size = 11.42 mins -> Math.round -> 11 mins
      const pairsPreviewResult = store.calculateRotationIntervalForPreview(2);
      expect(pairsPreviewResult).toBe(11);

      // 5. Test Scenario C: Validate explicit "Trios" strategy preview simulation bounds (forcedSize = 3)
      // (40 mins / 7 rotating player pool) * 3 subgroup size = 17.14 mins -> Math.round -> 17 mins
      const triosPreviewResult = store.calculateRotationIntervalForPreview(3);
      expect(triosPreviewResult).toBe(17);

      // 6. ABSOLUTE REGRESSION GUARD: Verify the live configuration profile value remains completely unmutated
      expect(store.matchConfig.subGroupSizeOverride).toBeNull();
    });

    it("should gracefully return full game duration when the active rotating pool matches or falls below available field slots", () => {
      const store = usePlayerStore.getState();

      store.updateMatchConfig({
        matchDuration: 50,
        totalFieldPositions: 7,
        includeGoalie: true, // 7 rotating spots
      });

      // Empty roster workspace or insufficient players to force structural rotation breaks
      usePlayerStore.setState({
        currentTeamId: "team-test-123",
        players: [],
      });

      const previewWithEmptyRoster =
        store.calculateRotationIntervalForPreview(2);
      expect(previewWithEmptyRoster).toBe(50); // Returns total game time boundary limits safely
    });
  });
});
