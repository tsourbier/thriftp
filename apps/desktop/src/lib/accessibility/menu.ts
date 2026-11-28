/**
 * Keyboard navigation shared by the anchored menu, the row context menu and the
 * command palette's menu surface (FR-082).
 *
 * The navigator owns the typeahead buffer and the focus ring; the panels own the
 * markup, so both an anchored menu and a pointer-positioned context menu behave
 * identically for arrows, Home/End, Escape and type-to-focus.
 */

export type MenuNavigator = {
  /** Forgets the typeahead buffer; call whenever the panel closes. */
  reset: () => void;
  focusFirst: () => void;
  focusRow: (index: number) => void;
  keydown: (event: KeyboardEvent) => void;
};

/**
 * @param panel the element holding the `role="menu"` rows
 * @param close closes the menu and returns focus to whatever opened it
 */
export function createMenuNavigator(
  panel: () => HTMLElement | null,
  close: () => void
): MenuNavigator {
  let typeahead = "";

  function rows(): HTMLButtonElement[] {
    const host = panel();
    if (!host) {
      return [];
    }
    return [...host.querySelectorAll<HTMLButtonElement>(".menu__item:not([disabled])")];
  }

  function focusRow(index: number): void {
    const list = rows();
    if (list.length === 0) {
      return;
    }
    const wrapped = ((index % list.length) + list.length) % list.length;
    list[wrapped].focus();
  }

  function currentIndex(): number {
    return rows().indexOf(document.activeElement as HTMLButtonElement);
  }

  function typeaheadMatch(character: string): void {
    typeahead += character.toLowerCase();
    const match = rows().find((row) =>
      row.textContent?.trim().toLowerCase().startsWith(typeahead)
    );
    if (match) {
      match.focus();
    }
  }

  function keydown(event: KeyboardEvent): void {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        focusRow(currentIndex() + 1);
        return;
      case "ArrowUp":
        event.preventDefault();
        focusRow(currentIndex() - 1);
        return;
      case "Home":
        event.preventDefault();
        focusRow(0);
        return;
      case "End":
        event.preventDefault();
        focusRow(rows().length - 1);
        return;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close();
        return;
      case "Tab":
        close();
        return;
      default:
        if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
          typeaheadMatch(event.key);
        }
    }
  }

  return {
    reset: () => {
      typeahead = "";
    },
    focusFirst: () => focusRow(0),
    focusRow,
    keydown
  };
}
