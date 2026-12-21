import { useEffect, useRef, useState } from "react";

// The panel stays open while the mouse is within this area around it.
const HEADER_WIDTH = 896; // max-w-4xl
const HEADER_MARGIN = 16; // inset-x-4
const SIDE_ROOM = 120;
const BOTTOM = 285;

/** Opens the categories panel on hover or click, and closes it when the mouse moves away. */
export function useCategoriesPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const openedByHoverAt = useRef(0);

  const close = () => setIsOpen(false);

  const openOnHover = () => {
    if (isOpen) return;
    openedByHoverAt.current = Date.now();
    setIsOpen(true);
  };

  const toggleOnClick = () => {
    // Hovering has just opened it, so this click was meant to open it too.
    if (isOpen && Date.now() - openedByHoverAt.current < 1000) return;
    setIsOpen(!isOpen);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onMouseMove = (e: MouseEvent) => {
      const edge = Math.max(HEADER_MARGIN, (window.innerWidth - HEADER_WIDTH) / 2) - SIDE_ROOM;
      if (e.clientY > BOTTOM || e.clientX < edge || e.clientX > window.innerWidth - edge) close();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseleave", close);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", close);
    };
  }, [isOpen]);

  return { isOpen, close, openOnHover, toggleOnClick };
}
