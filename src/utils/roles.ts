import { Player } from "@/components/game";

export const ROLE_LABELS: Record<Player["role"], string> = {
  white: "Mr. White",
  black: "Undercover",
  civilian: "Civilian",
};

export const ROLE_BADGES: Record<Player["role"], string> = {
  white: "badge badge--white",
  black: "badge badge--black",
  civilian: "badge badge--civilian",
};

/** The most infiltrators a group of this size can have. */
export const maxInfiltrators = (playerCount: number) =>
  Math.max(1, Math.floor(playerCount / 2));
