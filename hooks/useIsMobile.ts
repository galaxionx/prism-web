"use client";

import { useEffect, useState } from "react";

/**
 * SSR-safe viewport breakpoint hook for mobile shell behavior (< 768px).
 * Initializes after mount via rAF so SSR and initial hydration never diverge.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mql.matches);
    const raf = requestAnimationFrame(sync);

    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", sync);
      return () => {
        cancelAnimationFrame(raf);
        mql.removeEventListener("change", sync);
      };
    }

    mql.addListener(sync);
    return () => {
      cancelAnimationFrame(raf);
      mql.removeListener(sync);
    };
  }, []);

  return isMobile;
}

/**
 * Detects touch / mobile devices where single-finger 3D orbit should unlock explicitly.
 */
export function useIsMobileOrCoarse(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const widthMql = window.matchMedia("(max-width: 767px)");
    const coarseMql = window.matchMedia("(pointer: coarse)");
    const sync = () => setActive(widthMql.matches || coarseMql.matches);
    const raf = requestAnimationFrame(sync);

    if (
      typeof widthMql.addEventListener === "function" &&
      typeof coarseMql.addEventListener === "function"
    ) {
      widthMql.addEventListener("change", sync);
      coarseMql.addEventListener("change", sync);
      return () => {
        cancelAnimationFrame(raf);
        widthMql.removeEventListener("change", sync);
        coarseMql.removeEventListener("change", sync);
      };
    }

    widthMql.addListener(sync);
    coarseMql.addListener(sync);
    return () => {
      cancelAnimationFrame(raf);
      widthMql.removeListener(sync);
      coarseMql.removeListener(sync);
    };
  }, []);

  return active;
}
