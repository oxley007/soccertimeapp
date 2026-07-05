import { usePlayerStore } from "../usePlayerStore";

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

describe("NextSub Team CRUD Actions (TDD Cycles)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
  });

  it("should allow a coach to edit/update an existing team name smoothly", () => {
    usePlayerStore.getState().addTeam("Old Name FC");
    const targetTeam = usePlayerStore.getState().teams[0];

    // Action: Update the team name
    usePlayerStore.getState().updateTeam(targetTeam.id, "New Dynamic FC");

    expect(usePlayerStore.getState().teams[0].name).toBe("New Dynamic FC");
  });

  it("should delete a team and cascade-wipe all players belonging strictly to that team", () => {
    usePlayerStore.getState().addTeam("Team To Delete");
    usePlayerStore.getState().addTeam("Safe Team");

    const teamsList = usePlayerStore.getState().teams;
    const deleteId = teamsList[0].id;
    const safeId = teamsList[1].id;

    // Seed player into the team that will be deleted
    usePlayerStore.getState().addPlayer({
      teamId: deleteId,
      name: "Orphan Player",
      jerseyNumber: "10",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    // Seed player into the safe team
    usePlayerStore.getState().addPlayer({
      teamId: safeId,
      name: "Safe Player",
      jerseyNumber: "1",
      primaryPosition: "Goalie",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    expect(usePlayerStore.getState().players).toHaveLength(2);

    // Action: Delete the team
    usePlayerStore.getState().deleteTeam(deleteId);

    // Assertions
    expect(usePlayerStore.getState().teams).toHaveLength(1);
    expect(usePlayerStore.getState().teams[0].id).toBe(safeId);

    // Cascade check: The player from the deleted team should be completely gone
    const remainingPlayers = usePlayerStore.getState().players;
    expect(remainingPlayers).toHaveLength(1);
    expect(remainingPlayers[0].name).toBe("Safe Player");
  });
});
