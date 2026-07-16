import { usePlayerStore } from "../usePlayerStore";

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

describe("Feature 1: Match Attendance Checklist Engine (TDD)", () => {
  let teamId: string;

  beforeEach(() => {
    usePlayerStore.getState().resetStore();

    // Seed an active team profile context cleanly
    usePlayerStore.getState().addTeam("Rockets U11");
    teamId = usePlayerStore.getState().teams[0].id;
    usePlayerStore.getState().setCurrentTeam(teamId);
  });

  it("should initialize new players as attending by default", () => {
    usePlayerStore.getState().addPlayer({
      teamId,
      name: "Present Asset",
      jerseyNumber: "7",
      primaryPosition: "Midfielder",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const player = usePlayerStore.getState().players[0];
    expect(player.isAttending).toBe(true);
  });

  it("should cleanly flip the attendance state flag back and forth upon command", () => {
    usePlayerStore.getState().addPlayer({
      teamId,
      name: "Toggled Asset",
      jerseyNumber: "8",
      primaryPosition: "Defender",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const playerId = usePlayerStore.getState().players[0].id;

    // Toggle off (Mark Absent)
    usePlayerStore.getState().togglePlayerAttendance(playerId);
    expect(usePlayerStore.getState().players[0].isAttending).toBe(false);

    // Toggle on (Mark Present)
    usePlayerStore.getState().togglePlayerAttendance(playerId);
    expect(usePlayerStore.getState().players[0].isAttending).toBe(true);
  });

  it("should completely exclude absent players from live math rotation recommendations", () => {
    // 1️⃣ Add a tired player on the field
    usePlayerStore.getState().addPlayer({
      teamId,
      name: "Tired Star",
      jerseyNumber: "10",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    // 2️⃣ Add an absent player on the bench with 0 minutes (ideal candidate, but absent)
    usePlayerStore.getState().addPlayer({
      teamId,
      name: "Absent Bencher",
      jerseyNumber: "14",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const roster = usePlayerStore.getState().players;
    const tiredId = roster.find((p) => p.name === "Tired Star")!.id;
    const absentId = roster.find((p) => p.name === "Absent Bencher")!.id;

    // Establish field position status mappings
    usePlayerStore.getState().assignManualStatus(tiredId, "onField", "Forward");
    usePlayerStore.getState().assignManualStatus(absentId, "sub");

    // Seed tired star with playing time minutes history
    usePlayerStore.setState({
      players: usePlayerStore
        .getState()
        .players.map((p) =>
          p.id === tiredId ? { ...p, currentMatchOnFieldMinutes: 25 } : p,
        ),
    });

    // Mark the bench asset as absent
    usePlayerStore.getState().togglePlayerAttendance(absentId);

    // Run the calculation engine
    const recommendations = usePlayerStore
      .getState()
      .calculateSubstitutionRecommendations();

    // The recommendation pool must be empty because the only bench player is marked absent!
    expect(recommendations).toHaveLength(0);
  });
});
