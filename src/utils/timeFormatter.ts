export function formatSecondsToMinutes(totalSeconds: number): string {
  // 🛡️ Safety Guard against edge-case or uninitialized states
  if (!totalSeconds || totalSeconds < 0 || isNaN(totalSeconds)) {
    return "00:00";
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}
