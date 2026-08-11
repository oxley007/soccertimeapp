// src/store/slices/createNotificationSlice.ts
import * as Notifications from "expo-notifications";
import { StateCreator } from "zustand";
import { PlayerStoreState } from "../../types/player";
import { calculateRemainingSubTriggers } from "../utils/notificationHelpers";

let isSyncingNotifications = false;

export const createNotificationSlice: StateCreator<
  PlayerStoreState,
  [],
  [],
  any
> = (set, get) => ({
  hasDeclinedPermissionsOnce: false,
  scheduledTriggers: [],
  permissionPrePromptDismissed: false,

  setHasDeclinedPermissionsOnce: (declined: boolean) => {
    set({ hasDeclinedPermissionsOnce: declined });
  },

  setRemindersEnabled: (enabled: boolean) => {
    set((state: any) => ({
      matchConfig: { ...state.matchConfig, remindersEnabled: enabled },
    }));
    get().syncNotificationPipeline();
  },

  setPermissionPrePromptDismissed: (dismissed: boolean) => {
    set({ permissionPrePromptDismissed: dismissed });
  },

  syncNotificationPipeline: async () => {
    if (isSyncingNotifications) {
      return;
    }

    try {
      isSyncingNotifications = true;

      // 1. Clear all pending alerts to avoid duplicates
      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
      } catch (e) {}
      set({ scheduledTriggers: [] });

      const { matchConfig, liveMatch, calculateRotationInterval } = get();

      // 2. Exit early if notifications are disabled completely
      if (!matchConfig.remindersEnabled) {
        return;
      }

      // 3. Pre-flight check: ensure notification permissions are granted
      const permission = await Notifications.getPermissionsAsync();
      if (permission.status !== "granted") {
        return;
      }

      const newlyRegisteredIds: string[] = [];

      // =========================================================================
      // 🧭 CASE A: INTERMISSION ACTIVE (App is at halftime, screen may be locked)
      // =========================================================================
      if (liveMatch.intermissionActive) {
        const halftimeTotalSeconds =
          (matchConfig?.halftimeDuration ?? 300) + 120;
        const accumulatedIntermission =
          liveMatch.intermissionElapsedSeconds ?? 0;
        const computedDelaySeconds = Math.max(
          1,
          halftimeTotalSeconds - accumulatedIntermission,
        );

        try {
          const id = await Notifications.scheduleNotificationAsync({
            content: {
              title: "Halftime Over?",
              body: "The halftime break might be over. Open NextSub to kick off the second half!",
              sound: true,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: Math.floor(computedDelaySeconds),
            },
          });
          newlyRegisteredIds.push(id);
        } catch (err) {}

        set({ scheduledTriggers: newlyRegisteredIds });
        return; // 💥 Clean exit point for halftime
      }

      // =========================================================================
      // 🏃‍♂️ CASE B: LIVE MATCH RUNNING (Standard on-field substitution loops)
      // =========================================================================
      // 👇 SAFE: Moved down here so it only guards substitution scheduling loops!
      if (!liveMatch.isActive || !liveMatch.lastTimestamp) {
        return;
      }

      const rotationIntervalMinutes = calculateRotationInterval();
      const upcomingTriggers = calculateRemainingSubTriggers({
        elapsedSeconds: liveMatch.elapsedSeconds,
        lastTimestamp: liveMatch.lastTimestamp,
        matchDurationMinutes: matchConfig.matchDuration,
        rotationIntervalMinutes,
        currentPeriod: liveMatch.currentPeriod,
      });

      const nowEpoch = Date.now();

      for (const trigger of upcomingTriggers) {
        const computedDelaySeconds = Math.max(
          1,
          Math.floor((trigger.targetEpochMs - nowEpoch) / 1000),
        );
        try {
          const id = await Notifications.scheduleNotificationAsync({
            content: {
              title: "Player Substitutions Due!",
              body: `Match Time: ${Math.floor(trigger.matchTimeSeconds / 60)}:00 - Open NextSub to make player substitutions.`,
              sound: true,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
              seconds: computedDelaySeconds,
            },
          });
          newlyRegisteredIds.push(id);
        } catch (err) {}
      }

      set({ scheduledTriggers: newlyRegisteredIds });
    } finally {
      isSyncingNotifications = false;
    }
  },
});
