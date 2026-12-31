import { useEffect } from "react";

/** Starts a screen at the top, however far the last one was scrolled. */
export function useScrollToTop() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
}
