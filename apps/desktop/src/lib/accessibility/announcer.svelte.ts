/**
 * One polite live region for the whole window (FR-085).
 *
 * Status changes, transfer completions and clipboard results are announced
 * here instead of by moving focus, so keyboard users are told what happened
 * without losing their place in the panes.
 */

type Announcement = { text: string; seq: number };

let current = $state<Announcement>({ text: "", seq: 0 });

/** Queues `text` for the live region; repeating the same text re-announces it. */
export function announce(text: string): void {
  current = { text, seq: current.seq + 1 };
}

/** Reads the latest announcement; call from a component to keep it reactive. */
export function announcement(): Announcement {
  return current;
}
