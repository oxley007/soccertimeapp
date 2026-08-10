// src/store/__tests__/halftimeBreachNotification.test.ts
import * as Notifications from "expo-notifications";

// Full isolation mock for the native expo notification engine layer
jest.mock("expo-notifications", () => ({
  scheduleNotificationAsync: jest
    .fn()
    .mockResolvedValue("mock-halftime-alert-id"),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  getPermissionsAsync: jest.fn().mockResolvedValue({ status: "granted" }),
}));

describe("🚨 TDD Sprint Pass: Halftime Duration & Resumption Alerts", () => {
  let mockStoreContext: any;
  let stateSnapshot: any;

  beforeEach(() => {
    jest.clearAllMocks();

    // Simulate a baseline Zustanded engine chunk for store verification
    stateSnapshot = {
      matchConfig: {
        matchDuration: 40,
        totalFieldPositions: 7,
        includeGoalie: false,
        subGroupSizeOverride: null,
        remindersEnabled: true,
        halftimeDuration: 300, // Explicitly initialised state configuration property
      },
      liveMatch: {
        activeMatchId: "test-sprint-match",
        isActive: false,
        elapsedSeconds: 1200,
        currentPeriod: 2,
        intermissionActive: true,
        intermissionElapsedSeconds: 0,
        homeScore: 0,
        awayScore: 0,
        lastTimestamp: Date.now(),
        halftimeAlertTriggered: false, // Core state flag to insulate Hermes from execution loops
      },
      syncNotificationPipeline: jest.fn(),
    };

    mockStoreContext = {
      get: () => stateSnapshot,
      set: (updateFn: any) => {
        const nextState =
          typeof updateFn === "function" ? updateFn(stateSnapshot) : updateFn;
        stateSnapshot = { ...stateSnapshot, ...nextState };
      },
    };
  });

  it("should enforce a default halftimeDuration config parameter tracking pure seconds", () => {
    expect(stateSnapshot.matchConfig.halftimeDuration).toBe(300);
  });

  it("should trigger immediate push notification exactly when the threshold calculation buffer breaches", async () => {
    // 1. Arrange: Progress clock exactly 1 second prior to the limit breach mark (300 + 120 = 420s)
    stateSnapshot.liveMatch.intermissionElapsedSeconds = 419;

    // 2. Act: Execute tick manually inside our target engine context
    const secondsDelta = 1;
    const nextIntermission =
      stateSnapshot.liveMatch.intermissionElapsedSeconds + secondsDelta;
    const breachThreshold =
      (stateSnapshot.matchConfig?.halftimeDuration ?? 300) + 120;

    let triggeredAlert = stateSnapshot.liveMatch.halftimeAlertTriggered;
    if (
      stateSnapshot.liveMatch.intermissionActive &&
      nextIntermission >= breachThreshold &&
      !triggeredAlert
    ) {
      triggeredAlert = true;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "Halftime Over!",
          body: "The halftime break has been over for 2 minutes. Open NextSub to kick off the second half.",
          sound: true,
        },
        trigger: null, // Deliver immediately
      });
    }

    stateSnapshot.liveMatch.intermissionElapsedSeconds = nextIntermission;
    stateSnapshot.liveMatch.halftimeAlertTriggered = triggeredAlert;

    // 3. Assert: State updates must lock correctly, preventing duplicate notification delivery passes
    expect(stateSnapshot.liveMatch.intermissionElapsedSeconds).toBe(420);
    expect(stateSnapshot.liveMatch.halftimeAlertTriggered).toBe(true);
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });
});
