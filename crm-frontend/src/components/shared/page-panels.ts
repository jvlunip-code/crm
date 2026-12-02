import * as React from 'react';

export type PanelSide = 'start' | 'end';

export interface PanelState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Panel name, used in the toggle labels ("Ocultar Detalhes"). */
  label: string;
}

/** The page's collapsible side panels, for the header bar's reopen buttons. */
export const PagePanelsContext = React.createContext<Partial<Record<PanelSide, PanelState>>>({});

export const usePagePanels = () => React.useContext(PagePanelsContext);

function readOpen(key: string | undefined) {
  if (!key) return true;
  try {
    return window.localStorage.getItem(key) !== 'false';
  } catch {
    return true;
  }
}

/**
 * A boolean remembered in localStorage (true when nothing is stored). Re-read
 * when `key` changes: a page renders without panels while it loads, then
 * with them, in the same component instance.
 */
export function usePersistentOpen(key: string | undefined) {
  const [state, setState] = React.useState(() => ({ key, open: readOpen(key) }));
  if (state.key !== key) setState({ key, open: readOpen(key) });
  const open = state.key === key ? state.open : readOpen(key);

  const setOpen = React.useCallback(
    (next: boolean) => {
      setState({ key, open: next });
      if (!key) return;
      try {
        window.localStorage.setItem(key, String(next));
      } catch {
        // Private mode / storage full: the choice just isn't remembered.
      }
    },
    [key],
  );
  return [open, setOpen] as const;
}
