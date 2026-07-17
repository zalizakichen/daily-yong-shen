import { useEffect } from "react";

const PULSE_DURATION_MS = 6;
const DRAGGABLE_SELECTOR =
  "button.gan-zhi-token, button.wu-xing-token";
const DROP_SLOT_SELECTOR =
  ".gan-zhi-blank, .wu-xing-slot--drop, .wu-xing-slot--relation";

function pulse(): void {
  if (typeof navigator.vibrate !== "function") return;
  navigator.vibrate(PULSE_DURATION_MS);
}

function closestElement(
  target: EventTarget | null,
  selector: string,
): Element | null {
  return target instanceof Element ? target.closest(selector) : null;
}

function wheelIndex(wheel: HTMLElement): number | null {
  const item = wheel.querySelector<HTMLElement>(".wheel-item");
  const itemHeight = item?.getBoundingClientRect().height ?? 0;
  if (itemHeight <= 0) return null;
  return Math.round(wheel.scrollTop / itemHeight);
}

/**
 * Optional, self-contained vibration bridge for touch interactions.
 * Remove this component and its single mount in main.tsx to disable all haptics.
 */
export default function InteractionHaptics() {
  useEffect(() => {
    const wheelPositions = new WeakMap<HTMLElement, number>();
    let dragging = false;
    let activeDropSlot: Element | null = null;

    const rememberWheelPosition = (target: EventTarget | null) => {
      const wheel = closestElement(target, ".wheel-picker");
      if (!(wheel instanceof HTMLElement)) return;
      const index = wheelIndex(wheel);
      if (index !== null) wheelPositions.set(wheel, index);
    };

    const handleClick = () => {
      pulse();
    };

    const handleScroll = (event: Event) => {
      const wheel = closestElement(event.target, ".wheel-picker");
      if (!(wheel instanceof HTMLElement)) return;

      const index = wheelIndex(wheel);
      if (index === null) return;

      const previous = wheelPositions.get(wheel);
      wheelPositions.set(wheel, index);
      if (previous !== undefined && previous !== index) pulse();
    };

    const handleWheel = (event: WheelEvent) => {
      rememberWheelPosition(event.target);
    };

    const handlePointerDown = (event: PointerEvent) => {
      rememberWheelPosition(event.target);
      dragging = closestElement(event.target, DRAGGABLE_SELECTOR) !== null;
      activeDropSlot = dragging
        ? closestElement(event.target, DROP_SLOT_SELECTOR)
        : null;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging) return;

      const nextDropSlot =
        document
          .elementsFromPoint(event.clientX, event.clientY)
          .find((element) => element.matches(DROP_SLOT_SELECTOR)) ?? null;

      if (nextDropSlot === activeDropSlot) return;
      activeDropSlot = nextDropSlot;
      if (nextDropSlot) pulse();
    };

    const stopDragging = () => {
      dragging = false;
      activeDropSlot = null;
    };

    document.addEventListener("click", handleClick, true);
    document.addEventListener("scroll", handleScroll, true);
    document.addEventListener("wheel", handleWheel, {
      capture: true,
      passive: true,
    });
    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", stopDragging);
    window.addEventListener("pointercancel", stopDragging);

    return () => {
      document.removeEventListener("click", handleClick, true);
      document.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("wheel", handleWheel, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", stopDragging);
      window.removeEventListener("pointercancel", stopDragging);
    };
  }, []);

  return null;
}
