import { computePosition, flip, offset, shift } from "@floating-ui/dom";
import { useEffect } from "react";

/**
 * One tooltip for every element with `data-ce-tooltip` (and optionally `data-ce-shortcut`): toolbar and
 * bubble menu buttons. It shows after a short hover, or at once on keyboard focus, and never for a
 * button whose menu is open. The button's accessible name stays its `aria-label`.
 */

const SELECTOR = "[data-ce-tooltip]";
const DELAY = 400;

let users = 0;
let tip: HTMLDivElement | null = null;
let target: HTMLElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function hide() {
  clearTimeout(timer);
  target = null;
  if (tip) tip.hidden = true;
}

function show(element: HTMLElement) {
  if (!element.isConnected || element.getAttribute("aria-expanded") === "true") return;
  if (!tip) {
    tip = document.createElement("div");
    tip.className = "ce-tooltip";
    tip.setAttribute("role", "presentation");
    document.body.appendChild(tip);
  }
  const shortcut = element.dataset.ceShortcut;
  tip.replaceChildren(element.dataset.ceTooltip ?? "");
  if (shortcut) {
    const kbd = document.createElement("kbd");
    kbd.textContent = shortcut;
    tip.appendChild(kbd);
  }
  tip.hidden = false;
  const floating = tip;
  void computePosition(element, floating, {
    placement: "bottom",
    strategy: "fixed",
    middleware: [offset(6), flip(), shift({ padding: 6 })],
  }).then(({ x, y }) => {
    if (target === element) Object.assign(floating.style, { left: `${x}px`, top: `${y}px` });
  });
}

function schedule(element: HTMLElement | null, delay: number) {
  if (element === target) return;
  hide();
  if (!element) return;
  target = element;
  timer = setTimeout(() => show(element), delay);
}

const closest = (node: EventTarget | null) =>
  node instanceof Element ? node.closest<HTMLElement>(SELECTOR) : null;

const onPointerOver = (event: PointerEvent) => schedule(closest(event.target), DELAY);
const onFocusIn = (event: FocusEvent) => {
  const element = closest(event.target);
  if (element?.matches(":focus-visible")) schedule(element, 0);
};
const onKeyDown = (event: KeyboardEvent) => {
  if (event.key === "Escape") hide();
};

function install() {
  if (users++ > 0) return;
  document.addEventListener("pointerover", onPointerOver);
  document.addEventListener("pointerdown", hide, true);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("focusout", hide);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("scroll", hide, true);
}

function uninstall() {
  if (--users > 0) return;
  document.removeEventListener("pointerover", onPointerOver);
  document.removeEventListener("pointerdown", hide, true);
  document.removeEventListener("focusin", onFocusIn);
  document.removeEventListener("focusout", hide);
  document.removeEventListener("keydown", onKeyDown);
  document.removeEventListener("scroll", hide, true);
  hide();
  tip?.remove();
  tip = null;
}

/** Turns the shared tooltip on while the calling component is mounted. */
export function useTooltips() {
  useEffect(() => {
    install();
    return uninstall;
  }, []);
}
