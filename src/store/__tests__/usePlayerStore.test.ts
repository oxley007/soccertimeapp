import { syncMatchToFirebase } from "../../services/firebaseServices"; // Adjust path if needed
import { CreatePlayerPayload } from "../../types/player";
import { usePlayerStore } from "../usePlayerStore";

const mockSet = jest.fn();
const mockCommit = jest.fn();
const mockBatch = jest.fn(() => ({
  set: mockSet,
  commit: mockCommit,
}));

jest.mock("firebase/firestore", () => ({
  getFirestore: jest.fn(),
  writeBatch: () => mockBatch(),
  collection: jest.fn(),
  doc: jest.fn(),
}));

describe("NextSub Roster Store (TDD Cycles)", () => {
  beforeEach(() => {
    usePlayerStore.getState().resetStore();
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

    // Extract the current player snapshot array from the live store memory context
    const activePlayersList = usePlayerStore.getState().players;

    // Directly assert that your standalone service resolves cleanly without exceptions
    await expect(
      syncMatchToFirebase("test_user_id", "test_match_id", activePlayersList),
    ).resolves.not.toThrow();

    expect(mockBatch).toHaveBeenCalled();
    expect(mockCommit).toHaveBeenCalledTimes(1);
  });
});
