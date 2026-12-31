import sample from "lodash/sample";

/**
 * Picks a random player to go first. The previous starter is skipped (when
 * there is anyone else) so that the same player never starts twice in a row.
 */
export function pickStarter(names: string[], previous?: string): string {
  const candidates = names.filter((name) => name !== previous);
  return sample(candidates.length > 0 ? candidates : names) as string;
}

/** Rotates the list to begin at `start`, keeping the seating order intact. */
export function rotateTo<T>(items: T[], start: number): T[] {
  return [...items.slice(start), ...items.slice(0, start)];
}
