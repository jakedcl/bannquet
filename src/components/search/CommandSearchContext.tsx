'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type CommandSearchContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

const CommandSearchContext = createContext<CommandSearchContextValue | null>(null);

export function CommandSearchProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(() => setOpen((value) => !value), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggle();
        return;
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, toggle]);

  const value = useMemo(() => ({ open, setOpen, toggle }), [open, toggle]);
  return <CommandSearchContext.Provider value={value}>{children}</CommandSearchContext.Provider>;
}

export function useCommandSearch(): CommandSearchContextValue {
  const ctx = useContext(CommandSearchContext);
  if (!ctx) throw new Error('useCommandSearch must be used within CommandSearchProvider');
  return ctx;
}
