// src/store/slices/createNotificationSlice.ts
import * as Notifications from "expo-notifications";
import { StateCreator } from "zustand";
import { PlayerStoreState } from "../../types/player";
import { calculateRemainingSubTriggers } from "../utils/notificationHelpers";

// In-memory concurrency guard to completely isolate async execution tracks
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
      matchConfig: {
        ...state.matchConfig,
        remindersEnabled: enabled,
      },
    }));
    get().syncNotificationPipeline();
  },

  setPermissionPrePromptDismissed: (dismissed: boolean) => {
    set({ permissionPrePromptDismissed: dismissed });
  },

  syncNotificationPipeline: async () => {
    // 🛡️ MUTEX GATE: If a scheduling sweep pass is already running, instantly reject trailing threads!
    if (isSyncingNotifications) {
      return;
    }

    try {
      // Engage execution lock gate
      isSyncingNotifications = true;

      // 1. Unconditionally clear pending alerts to prevent duplicated notifications
      try {
        await Notifications.cancelAllScheduledNotificationsAsync();
      } catch (e) {
        // Intercept execution errors inside native test runtime paths safely
      }
      set({ scheduledTriggers: [] });

      const { matchConfig, liveMatch, calculateRotationInterval } = get();

      // 2. Safely halt scheduling if alerts are disabled, match is paused, or intermission is active
      if (
        !matchConfig.remindersEnabled ||
        !liveMatch.isActive ||
        liveMatch.intermissionActive ||
        !liveMatch.lastTimestamp
      ) {
        return;
      }

      // 3. Pre-flight check: ensure notification permissions have been granted
      const permission = await Notifications.getPermissionsAsync();
      if (permission.status !== "granted") {
        return;
      }

      // 4. Compute upcoming substitution markers using our pure utility engine
      const rotationIntervalMinutes = calculateRotationInterval();
      const upcomingTriggers = calculateRemainingSubTriggers({
        elapsedSeconds: liveMatch.elapsedSeconds,
        lastTimestamp: liveMatch.lastTimestamp,
        matchDurationMinutes: matchConfig.matchDuration,
        rotationIntervalMinutes,
        currentPeriod: liveMatch.currentPeriod,
      });

      const newlyRegisteredIds: string[] = [];
      const nowEpoch = Date.now();

      // 5. Build and schedule future notification entries on a safe background thread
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
        } catch (err) {
          // Fallback protection against unhandled native execution exceptions
        }
      }

      set({ scheduledTriggers: newlyRegisteredIds });
    } finally {
      // Always lift the structural lock gate once execution pipelines fully clear
      isSyncingNotifications = false;
    }
  },
});
