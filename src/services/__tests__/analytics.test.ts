import * as amplitude from "@amplitude/analytics-react-native";
import { analyticsService } from "../analytics";

// Clean, hoisted-safe module mocking
jest.mock("@amplitude/analytics-react-native", () => ({
  init: jest.fn(),
  track: jest.fn(),
}));

describe("Amplitude Analytics Infrastructure Suite", () => {
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    logSpy.mockRestore();
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("should format, isolate, and stream payloads asynchronously", () => {
    const payload = {
      availableBenchCount: 3,
      activeFieldCount: 8,
      tokenBalanceRemaining: 10,
    };

    // Act
    analyticsService.trackEvent("ROTATION_SUGGESTION_REQUESTED", payload);

    // Grab the tracked mock reference safely inside the test runtime
    expect(amplitude.track).not.toHaveBeenCalled();

    // Fast-forward processing loops
    jest.runAllTimers();

    // Assert
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("ROTATION_SUGGESTION_REQUESTED"),
      payload,
    );
    expect(amplitude.track).toHaveBeenCalledWith(
      "ROTATION_SUGGESTION_REQUESTED",
      payload,
    );
  });

  it("should capture and process complete game metrics asynchronously matching SR-2 criteria", () => {
    const trackingPayload = {
      matchId: "match-abc-123",
      totalDurationMinutes: 40,
      playerCount: 9,
      timestamp: 1784260000000,
    };

    // Act
    analyticsService.trackEvent("MATCH_COMPLETED", trackingPayload);

    // Assert immediately before microtask processing
    expect(amplitude.track).not.toHaveBeenCalled();

    // Fast-forward processing loops inside the fake timer landscape
    jest.runAllTimers();

    // Assert stream validation
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("MATCH_COMPLETED"),
      trackingPayload,
    );
    expect(amplitude.track).toHaveBeenCalledWith(
      "MATCH_COMPLETED",
      trackingPayload,
    );
  });
});
