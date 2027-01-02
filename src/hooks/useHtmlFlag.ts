import { useEffect } from "react";

/**
 * Puts a data attribute on <html> while something fixed to the foot of the screen is showing, so the other things down
 * there can step aside in CSS (layout.css, "The foot of the screen") without knowing about each other.
 */
export function useHtmlFlag(name: "data-nudge" | "data-sticky-bar" | "data-decision-bar", on: boolean) {
  useEffect(() => {
    if (!on) return;
    document.documentElement.setAttribute(name, "");
    return () => document.documentElement.removeAttribute(name);
  }, [name, on]);
}
