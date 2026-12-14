export const CANONICAL_ORIGIN = process.env.CANONICAL_ORIGIN || "http://localhost:4000";

export function canonicalUrl(path: string): string {
  return `${CANONICAL_ORIGIN}${path}`;
}
