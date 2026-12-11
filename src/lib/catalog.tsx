"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "./auth";
import { repo } from "./repo";
import type { ActivityCard, CategoryRow, Subcategory, Theme } from "./types";

interface Catalog {
  status: "loading" | "ready" | "error";
  categories: CategoryRow[];
  subcategories: Subcategory[];
  themes: Theme[];
  cards: ActivityCard[];
  /** Waktu saat katalog dimuat — untuk lencana BARU! */
  now: number;
  reload: () => void;
}

const CatalogContext = createContext<Catalog | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useAuth();
  const [state, setState] = useState<Omit<Catalog, "reload">>({ status: "loading", categories: [], subcategories: [], themes: [], cards: [], now: 0 });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!profile) return;
    let alive = true;
    Promise.all([repo.listCategories(), repo.listSubcategories(), repo.listThemes(), repo.listCards()])
      .then(([categories, subcategories, themes, cards]) => alive && setState({ status: "ready", categories, subcategories, themes, cards, now: Date.now() }))
      .catch(() => alive && setState((s) => ({ ...s, status: "error" })));
    return () => {
      alive = false;
    };
  }, [profile, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return <CatalogContext.Provider value={{ ...state, reload }}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): Catalog {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog harus di dalam CatalogProvider");
  return ctx;
}

const NEW_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export function isNew(publishAt: string, now: number) {
  const t = Date.parse(publishAt);
  return t <= now && now - t < NEW_WINDOW_MS;
}
