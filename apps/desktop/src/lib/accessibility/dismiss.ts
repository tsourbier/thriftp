/**
 * Closes a floating panel on a pointer press outside `anchor` or on Escape.
 *
 * Popovers and menus share this so that dismissal behaves the same everywhere:
 * a press inside the anchor stays open, a press anywhere else closes, and
 * Escape closes without also reaching the shell's own key handling.
 *
 * Returns a teardown function; call it from an `$effect` while the panel is open.
 */
export function dismissOnOutside(
  anchor: HTMLElement | null,
  close: () => void
): () => void {
  const onPointer = (event: PointerEvent) => {
    if (anchor?.contains(event.target as Node)) {
      return;
    }
    close();
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") {
      return;
    }
    event.stopPropagation();
    close();
  };
  window.addEventListener("pointerdown", onPointer);
  window.addEventListener("keydown", onKeydown);
  return () => {
    window.removeEventListener("pointerdown", onPointer);
    window.removeEventListener("keydown", onKeydown);
  };
}
