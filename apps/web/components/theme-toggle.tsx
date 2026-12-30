"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

/** next-themes marks the mode with a class on <html>; watch that class. */
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });

  return () => {
    observer.disconnect();
  };
};

const readDark = () => document.documentElement.classList.contains("dark");

/** The server can't know the stored choice, so the pressed state waits for the client. */
const readServer = () => null;

/**
 * Light or dark. The page follows the system until the reader picks; both
 * icons render and the stylesheet shows the one for the mode in force, so
 * the server render already matches.
 */
export const ThemeToggle = () => {
  const { setTheme } = useTheme();
  const dark = useSyncExternalStore(subscribe, readDark, readServer);

  return (
    <button
      aria-label="Dark theme"
      aria-pressed={dark ?? undefined}
      className="theme-toggle"
      onClick={() => {
        setTheme(dark === true ? "light" : "dark");
      }}
      type="button"
    >
      <Sun aria-hidden="true" className="theme-toggle-sun" size={16} strokeWidth={1.5} />
      <Moon aria-hidden="true" className="theme-toggle-moon" size={16} strokeWidth={1.5} />
    </button>
  );
};
