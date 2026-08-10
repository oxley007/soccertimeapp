// src/services/__tests__/analytics.test.ts
process.env.EXPO_PUBLIC_AMPLITUDE_API_KEY = "mock-api-key-for-jest-runners";
jest.mock("@amplitude/analytics-react-native", () => {
  // 👉 FIX: Seed the environment variable directly inside the hoisted mock block
  process.env.EXPO_PUBLIC_AMPLITUDE_API_KEY = "mock-api-key-for-jest-runners";
  return {
    init: jest.fn(),
    track: jest.fn(),
  };
});

// Now load your target modules safely
import * as amplitude from "@amplitude/analytics-react-native";
import { analyticsService } from "../analytics";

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

  // 🌟 NEW SPRINT SPECIFICATION: Asserts compilation types and background streaming
  it("should validate and capture the new subscription_expired intercept metadata structure asynchronously", () => {
    const monetisationPayload = {
      interceptTriggerReason: "subscription_expired" as const,
    };

    // Act
    analyticsService.trackEvent(
      "MONETISATION_INTERCEPT_SHOWN",
      monetisationPayload,
    );

    // Assert immediate state insulation
    expect(amplitude.track).not.toHaveBeenCalled();

    // Flush macro-task execution queue
    jest.runAllTimers();

    // Verify both console logger diagnostic pipelines and analytics engine delivery
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("MONETISATION_INTERCEPT_SHOWN"),
      monetisationPayload,
    );
    expect(amplitude.track).toHaveBeenCalledWith(
      "MONETISATION_INTERCEPT_SHOWN",
      monetisationPayload,
    );
  });
});
