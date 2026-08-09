// src/store/__tests__/authLifecycleSync.test.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";
import { DatabaseService } from "../../services/databaseService";
import { usePlayerStore } from "../usePlayerStore";

jest.mock("../../services/databaseService");
jest.mock("@react-native-async-storage/async-storage");

describe("NextSub Auth Lifecycle TDD Sync Specifications", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Seed initial Zustand memory configurations safely
    usePlayerStore.setState({
      currentTeamId: "team-123",
      players: [{ id: "p1", name: "Player 1" } as any],
    });
  });

  it("should truncate SQLite layers and rehydrate Zustand store state on login recovery", async () => {
    const mockBackupPayload = {
      storeState: {
        currentTeamId: "team-789",
        players: [{ id: "p2", name: "Player 2" }],
      } as any,
      sqliteRows: [{ player_id: "p2", minutes_played: 45 }],
    };

    const spyExecuteWrite = jest.spyOn(
      DatabaseService,
      "executeWriteTransaction",
    );

    // Action under test
    await usePlayerStore.getState().restoreUserCloudSession(mockBackupPayload);

    expect(spyExecuteWrite).toHaveBeenCalled();
    expect(usePlayerStore.getState().currentTeamId).toBe("team-789");
  });

  // src/store/__tests__/authLifecycleSync.test.ts

  it("should clear everything when a user selects a full data wipe on logout", async () => {
    let alertSuccessCallback: () => Promise<void> = async () => {};

    // Convert Alert.alert into a mock spy on-the-fly inside the test execution block
    const alertSpy = jest
      .spyOn(Alert, "alert")
      .mockImplementation((title, msg, buttons) => {
        if (!buttons) return;
        const wipeButton = buttons.find(
          (b: any) => b.text === "Wipe Everything",
        );
        if (wipeButton && wipeButton.onPress) {
          alertSuccessCallback = wipeButton.onPress as any;
        }
      });

    const mockRedirect = jest.fn();

    // 🚀 THE FIX: Do NOT await this line directly, otherwise the promise blocks execution!
    const logoutPromise = usePlayerStore
      .getState()
      .triggerSecureLogout(mockRedirect);

    // 🚀 Fire the intercepted button click callback to trigger the store's async pipeline
    await alertSuccessCallback();

    // 🚀 Now await the master wrapper promise to let runtime macro-tasks conclude cleanly
    await logoutPromise;

    expect(alertSpy).toHaveBeenCalled();
    expect(AsyncStorage.clear).toHaveBeenCalled();
    expect(usePlayerStore.getState().players.length).toBe(0);
    expect(mockRedirect).toHaveBeenCalled();
  });
});
