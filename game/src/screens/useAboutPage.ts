import { useEffect, useState, type RefObject } from "react";

/**
 * The about page is a step in the browser's history, so the back button and the back swipe
 * return to the result instead of leaving the game.
 */
export function useAboutPage(linkRef: RefObject<HTMLElement>) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const link = linkRef.current;
    const onPopState = () => setIsOpen(false);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      link?.focus();
    };
  }, [isOpen, linkRef]);

  function open() {
    window.history.pushState(null, "");
    setIsOpen(true);
  }

  return { isOpen, open, close: () => window.history.back() };
}
