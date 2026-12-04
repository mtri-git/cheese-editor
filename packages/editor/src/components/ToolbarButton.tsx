import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

import type { IconComponent } from "../core/types";

export interface ToolbarButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "title"> {
  icon?: IconComponent;
  title: string;
  active?: boolean;
  /** Shown after the title in the tooltip, e.g. "Mod-B". */
  shortcut?: string;
  children?: ReactNode;
}

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const MAC_KEYS: Record<string, string> = { Mod: "⌘", Shift: "⇧", Alt: "⌥" };

/** "Mod-Shift-Z" as "⌘⇧Z" on a Mac and "Ctrl+Shift+Z" elsewhere. */
function formatShortcut(shortcut: string) {
  const keys = shortcut.split("-");
  return isMac
    ? keys.map((key) => MAC_KEYS[key] ?? key).join("")
    : keys.map((key) => (key === "Mod" ? "Ctrl" : key)).join("+");
}

export const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
  ({ icon: Icon, title, active, shortcut, children, className, ...rest }, ref) => (
    <button
      ref={ref}
      type="button"
      className={["ce-btn", active && "is-active", className].filter(Boolean).join(" ")}
      data-ce-tooltip={title}
      data-ce-shortcut={shortcut ? formatShortcut(shortcut) : undefined}
      aria-label={title}
      aria-pressed={active}
      onMouseDown={(event) => event.preventDefault()}
      {...rest}
    >
      {Icon && <Icon size={18} />}
      {children}
    </button>
  ),
);
ToolbarButton.displayName = "ToolbarButton";

export function ToolbarSeparator() {
  return <span className="ce-separator" role="separator" />;
}
