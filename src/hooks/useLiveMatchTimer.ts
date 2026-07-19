import { useEffect, useMemo } from "react";
import { Vibration } from "react-native";
import { usePlayerStore } from "../store/usePlayerStore";

export function useLiveMatchTimer() {
  // 💡 Optimization: Pull exact primitives to minimize re-render notifications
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
    const totalTargetSeconds = matchDuration * 60;
    return elapsedSeconds >= totalTargetSeconds;
  }, [elapsedSeconds, matchDuration]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (isMatchTimerFinished) {
      if (isActive) {
        pauseLiveMatchClock();
      }
      return;
    }

    if (isActive || intermissionActive) {
      intervalId = setInterval(() => {
        const { requestVibration } = tickLiveMatchClock(1);
        if (requestVibration) {
          Vibration.vibrate([0, 500, 200, 500]);
        }
      }, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isActive, intermissionActive, isMatchTimerFinished]);

  return { isMatchTimerFinished };
}
