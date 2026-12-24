/** Only same-site relative paths are allowed (blocks open redirects like //evil.com or /\evil.com). */
export function safeNext(next: unknown): string | null {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}
