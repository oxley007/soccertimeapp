import { usePlayerStore } from "../usePlayerStore";

describe("NextSub Drag & Drop Tactical Pitch Matrix (TDD)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
    usePlayerStore.getState().addTeam("U12 Rockets");
    const activeTeams = usePlayerStore.getState().teams;
    if (activeTeams.length > 0) {
      usePlayerStore.getState().setCurrentTeam(activeTeams[0].id);
    }
  });

  it("should default newly added players to the bench with null pitch coordinates", () => {
    const store = usePlayerStore.getState();
    store.addPlayer({
      teamId: store.currentTeamId!,
      name: "Andrew",
      jerseyNumber: "AO",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const player = usePlayerStore.getState().players[0];
    expect(player.currentStatus).toBe("sub");
    expect(player.pitchCoordinates).toBeNull();
  });

  it("should successfully snap a player to a specific grid coordinate position and mark them as onField", () => {
    const store = usePlayerStore.getState();
    store.addPlayer({
      teamId: store.currentTeamId!,
      name: "Andrew",
      jerseyNumber: "AO",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const playerId = usePlayerStore.getState().players[0].id;

    // Simulate moving Andrew into Forward Row, Column Index 2 [AO]
    store.assignPlayerToCoordinate(playerId, { row: "Forward", colIndex: 2 });

    const updatedPlayer = usePlayerStore.getState().players[0];
    expect(updatedPlayer.currentStatus).toBe("onField");
    expect(updatedPlayer.pitchCoordinates).toEqual({
      row: "Forward",
      colIndex: 2,
    });
  });

  it("should automatically evict or displace a player if another player is dropped onto their slot coordinate", () => {
    const store = usePlayerStore.getState();
    const teamId = store.currentTeamId!;

    store.addPlayer({
      teamId,
      name: "Andrew",
      jerseyNumber: "AO",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });
    store.addPlayer({
      teamId,
      name: "Dylan",
      jerseyNumber: "DY",
      primaryPosition: "Forward",
      secondaryPositions: [],
      pitchCoordinates: null,
    });

    const p1 = usePlayerStore.getState().players[0].id;
    const p2 = usePlayerStore.getState().players[1].id;

    // Drop Andrew into Forward Row, Column 4
    store.assignPlayerToCoordinate(p1, { row: "Forward", colIndex: 4 });

    // Drop Dylan into the EXACT SAME slot coordinate
    store.assignPlayerToCoordinate(p2, { row: "Forward", colIndex: 4 });

    const updatedAndrew = usePlayerStore
      .getState()
      .players.find((p) => p.id === p1)!;
    const updatedDylan = usePlayerStore
      .getState()
      .players.find((p) => p.id === p2)!;

    // Andrew should be automatically kicked back to the bench!
    expect(updatedAndrew.currentStatus).toBe("sub");
    expect(updatedAndrew.pitchCoordinates).toBeNull();

    // Dylan successfully claims the slot
    expect(updatedDylan.currentStatus).toBe("onField");
    expect(updatedDylan.pitchCoordinates).toEqual({
      row: "Forward",
      colIndex: 4,
    });
  });
});
