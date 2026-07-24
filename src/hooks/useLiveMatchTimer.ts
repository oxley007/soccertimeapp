// src/hooks/useLiveMatchTimer.ts
import { useEffect, useMemo } from "react";
import { Vibration } from "react-native";
import { usePlayerStore } from "../store/usePlayerStore";

export function useLiveMatchTimer() {
  const matchDuration = usePlayerStore(
    (state) => state.matchConfig.matchDuration,
  );
  const elapsedSeconds = usePlayerStore(
    (state) => state.liveMatch.elapsedSeconds,
  );
  const isActive = usePlayerStore((state) => state.liveMatch.isActive);
  const intermissionActive = usePlayerStore(
    (state) => state.liveMatch.intermissionActive,
  );

  const tickLiveMatchClock = usePlayerStore(
    (state) => state.tickLiveMatchClock,
  );
  const pauseLiveMatchClock = usePlayerStore(
    (state) => state.pauseLiveMatchClock,
  );

  const isMatchTimerFinished = useMemo(() => {
    return elapsedSeconds >= matchDuration * 60;
  }, [elapsedSeconds, matchDuration]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (isMatchTimerFinished) {
      if (isActive) pauseLiveMatchClock();
      return;
    }

    if (isActive || intermissionActive) {
      // 🚀 When the app wakes up from the background, this interval fires instantly.
      // Because our new slice checks real-world time drift, the clock catches up on the very first tick.
      intervalId = setInterval(() => {
        const result = tickLiveMatchClock(1);
        if (result?.requestVibration) {
          Vibration.vibrate([0, 500, 200, 500]);
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [
    isActive,
    intermissionActive,
    isMatchTimerFinished,
    tickLiveMatchClock,
    pauseLiveMatchClock,
  ]);

  return { isMatchTimerFinished };
}
