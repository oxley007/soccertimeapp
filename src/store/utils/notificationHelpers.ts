// src/store/utils/notificationHelpers.ts

export interface SubstitutionTrigger {
  id: string;
  matchTimeSeconds: number; // The exact second mark in the match timeline (e.g. 300 for 5:00)
  targetEpochMs: number; // The absolute epoch millisecond time when the notification must fire
}

interface CalculateTriggersParams {
  elapsedSeconds: number;
  lastTimestamp: number | null;
  matchDurationMinutes: number;
  rotationIntervalMinutes: number;
  currentPeriod: number;
}

/**
 * Calculates absolute future wall-clock epoch timestamps for upcoming substitution alerts.
 * Accounts for mid-match foreground catch-ups by evaluating remaining intervals only.
 */
export function calculateRemainingSubTriggers({
  elapsedSeconds,
  lastTimestamp,
  matchDurationMinutes,
  rotationIntervalMinutes,
  currentPeriod,
}: CalculateTriggersParams): SubstitutionTrigger[] {
  // If the clock is paused or an absolute anchor timestamp is absent, do not queue reminders
  if (!lastTimestamp || rotationIntervalMinutes <= 0) {
    return [];
  }

  const totalMatchSeconds = matchDurationMinutes * 60;
  const intervalSeconds = rotationIntervalMinutes * 60;
  const halfTimeSeconds = totalMatchSeconds / 2;
  const triggers: SubstitutionTrigger[] = [];

  // Determine bounds based on active period
  let currentTargetSeconds = intervalSeconds;

  while (currentTargetSeconds < totalMatchSeconds) {
    // Only schedule alerts that belong to the current half and haven't elapsed yet
    if (currentTargetSeconds > elapsedSeconds) {
      if (currentPeriod === 1 && currentTargetSeconds >= halfTimeSeconds) {
        // Let the game clock handle the halftime vibration boundary naturally
        break;
      }

      // Calculate real-world wall clock execution time based on the match clock anchor
      const secondsUntilTrigger = currentTargetSeconds - elapsedSeconds;
      const targetEpochMs = Date.now() + secondsUntilTrigger * 1000;

      triggers.push({
        id: `sub-block-period${currentPeriod}-${currentTargetSeconds}s`,
        matchTimeSeconds: currentTargetSeconds,
        targetEpochMs,
      });
    }
    currentTargetSeconds += intervalSeconds;
  }

  return triggers;
}
