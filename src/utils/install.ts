import { useSyncExternalStore } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * - `prompt`: the browser can show its own install dialog
 * - `ios`: only possible by hand, through the Share menu
 * - `none`: already installed, or not supported
 */
export type InstallMethod = "prompt" | "ios" | "none";

const SNOOZE_KEY = "install-snoozed-until";
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;

let promptEvent: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

// Registered on load, because the browser may offer this before React runs.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    promptEvent = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    promptEvent = null;
    notify();
  });
}

function isIos() {
  const { userAgent, platform, maxTouchPoints } = navigator;
  // iPads identify as Macs, but Macs have no touch screen.
  return (
    /iPhone|iPad|iPod/.test(userAgent) ||
    (platform === "MacIntel" && maxTouchPoints > 1)
  );
}

function getMethod(): InstallMethod {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "none";
  if (promptEvent) return "prompt";
  return isIos() ? "ios" : "none";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useInstallMethod = () =>
  useSyncExternalStore<InstallMethod>(subscribe, getMethod, () => "none");

/** Shows the browser's install dialog. Each event can only be used once. */
export async function promptInstall() {
  const event = promptEvent;
  if (!event) return;
  promptEvent = null;
  await event.prompt();
  await event.userChoice;
  notify();
}

/** Storage can be blocked; then the suggestion just isn't shown. */
export function canSuggestInstall() {
  try {
    return Date.now() > Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
  } catch {
    return false;
  }
}

export function snoozeInstall() {
  try {
    localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));
  } catch {}
}
