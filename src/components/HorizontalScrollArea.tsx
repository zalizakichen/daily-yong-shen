import { useEffect, useRef, type ReactNode } from "react";

type Props = {
  className?: string;
  children: ReactNode;
};

/** Lets nested horizontal scroll work inside a vertically scrollable page on iOS. */
export default function HorizontalScrollArea({ className = "", children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("ontouchstart" in window)) return;

    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let axis: "none" | "x" | "y" = "none";

    const onTouchStart = (event: TouchEvent) => {
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      startScrollLeft = el.scrollLeft;
      axis = "none";
    };

    const onTouchMove = (event: TouchEvent) => {
      const dx = event.touches[0].clientX - startX;
      const dy = event.touches[0].clientY - startY;

      if (axis === "none") {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }

      if (axis !== "x") return;
      if (el.scrollWidth <= el.clientWidth) return;

      el.scrollLeft = startScrollLeft - dx;
      event.preventDefault();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
