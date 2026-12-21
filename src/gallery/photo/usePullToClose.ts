import { useEffect, useRef, useState, type TouchEvent } from "react";

/** How far past the end to scroll before the photo closes, in px. */
const PULL_DISTANCE = 180;

/**
 * Closes the photo when the visitor keeps scrolling past the end of the panel
 * and then lets go. `progress` goes from 0 to 1 as they pull.
 */
export function usePullToClose(photo: object | null, onClose: () => void) {
  const panelRef = useRef<HTMLDivElement>(null);
  const pulled = useRef(0);
  const lastTouchY = useRef(0);
  const wheelEnd = useRef<number | undefined>(undefined);
  const [progress, setProgress] = useState(0);

  const pull = (distance: number) => {
    pulled.current = distance;
    setProgress(Math.min(distance / PULL_DISTANCE, 1));
  };
  const letGo = () => (pulled.current >= PULL_DISTANCE ? onClose() : pull(0));
  const isAtEnd = () => {
    const panel = panelRef.current;
    return panel !== null && panel.scrollHeight - panel.scrollTop - panel.clientHeight < 1;
  };

  // Start over for each photo, and stop waiting when the page goes away.
  useEffect(() => {
    pull(0);
    return () => clearTimeout(wheelEnd.current);
  }, [photo]);

  // React's own onWheel can't preventDefault, so listen on the element.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const onWheel = (e: WheelEvent) => {
      if (isAtEnd() && e.deltaY > 0) {
        e.preventDefault();
        pull(pulled.current + e.deltaY);
      } else {
        pull(0);
      }
      // A wheel has no "let go", so wait for it to go quiet.
      clearTimeout(wheelEnd.current);
      wheelEnd.current = window.setTimeout(letGo, 400);
    };
    panel.addEventListener("wheel", onWheel, { passive: false });
    return () => panel.removeEventListener("wheel", onWheel);
  }, [onClose]);

  const touchHandlers = {
    onTouchStart: (e: TouchEvent) => {
      lastTouchY.current = e.touches[0].clientY;
    },
    onTouchMove: (e: TouchEvent) => {
      const moved = lastTouchY.current - e.touches[0].clientY;
      lastTouchY.current = e.touches[0].clientY;
      if (moved > 0 && isAtEnd()) pull(pulled.current + moved);
      else if (moved < 0) pull(0);
    },
    onTouchEnd: letGo,
    onTouchCancel: letGo,
  };

  return { panelRef, progress, touchHandlers };
}
