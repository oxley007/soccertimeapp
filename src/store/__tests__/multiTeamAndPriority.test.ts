import { usePlayerStore } from "../usePlayerStore";

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

describe("NextSub Multi-Team & Position Priority (TDD Cycles)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
  });

  it("should allow creating multiple teams and switching the active context cleanly", () => {
    usePlayerStore.getState().addTeam("Red Rockets U10");
    usePlayerStore.getState().addTeam("Blue Blasters U12");

    const activeTeams = usePlayerStore.getState().teams;
    expect(activeTeams).toHaveLength(2);
    expect(activeTeams[0].name).toBe("Red Rockets U10");

    // Switch context
    usePlayerStore.getState().setCurrentTeam(activeTeams[1].id);
    expect(usePlayerStore.getState().currentTeamId).toBe(activeTeams[1].id);
  });

  it("should strict-filter the roster list so players are completely isolated by teamId matching keys", () => {
    // Setup two teams
    usePlayerStore.getState().addTeam("Team A");
    usePlayerStore.getState().addTeam("Team B");
    const targetTeamsList = usePlayerStore.getState().teams;
    const teamAId = targetTeamsList[0].id;
    const teamBId = targetTeamsList[1].id;

    // Add player to Team A
    usePlayerStore.getState().addPlayer({
      teamId: teamAId,
      name: "Andrew Forward",
      jerseyNumber: "9",
      primaryPosition: "Forward",
      secondaryPositions: ["Midfielder"],
      pitchCoordinates: null,
    });

    // Add player to Team B
    usePlayerStore.getState().addPlayer({
      teamId: teamBId,
      name: "Jay Defender",
      jerseyNumber: "4",
      primaryPosition: "Defender",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    // Set active scope to Team A, simulate a filtered roster component view lookup
    usePlayerStore.getState().setCurrentTeam(teamAId);
    const totalGlobalPool = usePlayerStore.getState().players;
    const teamAPlayersOnly = totalGlobalPool.filter(
      (p) => p.teamId === usePlayerStore.getState().currentTeamId,
    );

    expect(teamAPlayersOnly).toHaveLength(1);
    expect(teamAPlayersOnly[0].name).toBe("Andrew Forward");
    expect(teamAPlayersOnly[0].primaryPosition).toBe("Forward");
    expect(teamAPlayersOnly[0].secondaryPositions).toEqual(["Midfielder"]);
  });
});
