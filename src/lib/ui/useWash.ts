import { useEffect } from "react";
import palette from "../../data/card-palette.json";

type Palette = Record<string, { wash: string; accent: string }>;

/** Tint the whole page with a card's own color. Pass null for plain paper. */
export function useWash(slug: string | null | undefined) {
  useEffect(() => {
    const color = slug ? (palette as Palette)[slug]?.wash : undefined;
    const root = document.documentElement;
    if (color) root.style.setProperty("--wash", color);
    else root.style.removeProperty("--wash");
    return () => {
      root.style.removeProperty("--wash");
    };
  }, [slug]);
}
