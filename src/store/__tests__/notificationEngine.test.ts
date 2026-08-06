// src/store/__tests__/notificationEngine.test.ts
import { calculateRemainingSubTriggers } from "../utils/notificationHelpers";

describe("NextSub Notification Engine - Pure Utility Strategy Suite", () => {
  const fixedMatchDuration = 40; // 40 minute total match
  const fixedInterval = 5; // Sub every 5 minutes

  it("should calculate remaining substitution intervals during Period 1 play", () => {
    const fakeAnchor = Date.now() - 120 * 1000; // 2 minutes elapsed (120 seconds)

    const triggers = calculateRemainingSubTriggers({
      elapsedSeconds: 120,
      lastTimestamp: fakeAnchor,
      matchDurationMinutes: fixedMatchDuration,
      rotationIntervalMinutes: fixedInterval,
      currentPeriod: 1,
    });

    // Sub blocks happen at 5m (300s), 10m (600s), 15m (900s). Halftime is 20m (1200s).
    // Remaining blocks in 1st half: 3 (5, 10, 15)
    expect(triggers).toHaveLength(3);
    expect(triggers[0].matchTimeSeconds).toBe(300);
    expect(triggers[1].matchTimeSeconds).toBe(600);
    expect(triggers[2].matchTimeSeconds).toBe(900);
  });

  it("should return an empty trigger queue if the game clock is explicitly paused", () => {
    const triggers = calculateRemainingSubTriggers({
      elapsedSeconds: 120,
      lastTimestamp: null, // Clock is paused
      matchDurationMinutes: fixedMatchDuration,
      rotationIntervalMinutes: fixedInterval,
      currentPeriod: 1,
    });

    expect(triggers).toHaveLength(0);
  });

  it("should correctly handle late-game intervals during Period 2 play", () => {
    // 22 minutes elapsed into the match (2 minutes into the second half)
    const elapsedSeconds = 22 * 60;
    const fakeAnchor = Date.now() - elapsedSeconds * 1000;

    const triggers = calculateRemainingSubTriggers({
      elapsedSeconds,
      lastTimestamp: fakeAnchor,
      matchDurationMinutes: fixedMatchDuration,
      rotationIntervalMinutes: fixedInterval,
      currentPeriod: 2,
    });

    // Match total is 40m. Remaining intervals are at 25m, 30m, and 35m.
    expect(triggers).toHaveLength(3);
    expect(triggers[0].matchTimeSeconds).toBe(25 * 60);
    expect(triggers[1].matchTimeSeconds).toBe(30 * 60);
    expect(triggers[2].matchTimeSeconds).toBe(35 * 60);
  });
});
