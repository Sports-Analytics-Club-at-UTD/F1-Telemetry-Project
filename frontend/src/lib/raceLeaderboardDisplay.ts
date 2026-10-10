/* ==================== Format Finish Clock Seconds ==================== */
export function formatFinishClockSeconds(seconds: number | null | undefined): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) return null;
  const wholeMilliseconds = Math.round(seconds * 1000);
  const hours = Math.floor(wholeMilliseconds / 3_600_000);
  const minutes = Math.floor((wholeMilliseconds % 3_600_000) / 60_000);
  const remaining = wholeMilliseconds % 60_000;
  const secs = Math.floor(remaining / 1000);
  const millis = remaining % 1000;
  const clock = `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
  return hours > 0 ? `${hours}:${clock}` : clock;
}

/* ==================== Parse Finish Clock To Seconds ==================== */
export function parseFinishClockToSeconds(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = value.trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:\.(\d+))?$/);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const fraction = Number(`0.${match[4] ?? "0"}`);
  if (minutes >= 60 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds + fraction;
}
