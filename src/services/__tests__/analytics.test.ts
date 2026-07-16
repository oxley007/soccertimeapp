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
});
