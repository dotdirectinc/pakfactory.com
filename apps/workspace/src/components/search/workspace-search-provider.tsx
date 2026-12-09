"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { WorkspaceSearchScope } from "@/lib/search/types";

type WorkspaceSearchContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  query: string;
  setQuery: (query: string) => void;
  scope: WorkspaceSearchScope;
  setScope: (scope: WorkspaceSearchScope) => void;
};

const WorkspaceSearchContext =
  createContext<WorkspaceSearchContextValue | null>(null);

export function WorkspaceSearchProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<WorkspaceSearchScope>("all");

  const onKeyDown = useCallback((event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      setOpen((prev) => !prev);
    }
  }, []);

  useEffect(() => {
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onKeyDown]);

  const value = useMemo(
    () => ({ open, setOpen, query, setQuery, scope, setScope }),
    [open, query, scope],
  );

  return (
    <WorkspaceSearchContext.Provider value={value}>
      {children}
    </WorkspaceSearchContext.Provider>
  );
}

export function useWorkspaceSearch(): WorkspaceSearchContextValue {
  const ctx = useContext(WorkspaceSearchContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceSearch must be used within WorkspaceSearchProvider",
    );
  }
  return ctx;
}
