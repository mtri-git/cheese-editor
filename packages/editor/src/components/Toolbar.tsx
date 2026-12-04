import type { Editor } from "@tiptap/core";
import { useCurrentEditor, useEditorState } from "@tiptap/react";
import { Ellipsis, Plus } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import { getTranslator, resolveText } from "../core/i18n";
import { getFeatures } from "../core/registry";
import type { SlashItem, ToolbarItem } from "../core/types";
import { MenuItem, Popover } from "./Popover";
import { useTooltips } from "./Tooltip";

export interface ToolbarProps {
  className?: string;
  /**
   * Collapse block insertions (image, table, callout, custom nodes...) into one "Insert" dropdown.
   * Built from slash items outside the "Basic" group, and those with a button in the "insert" group;
   * toolbar buttons with the same id are hidden.
   * Default true.
   */
  insertMenu?: boolean;
  /** Accessible name of the toolbar. Default "Formatting", in the editor's language. */
  label?: string;
}

interface Group {
  name: string;
  items: ToolbarItem[];
}

/** Groups never moved into the "More" menu: the Insert dropdown, and import / export at the end. */
const PINNED = new Set(["insertMenu", "io"]);

function InsertMenu({ editor, items }: { editor: Editor; items: SlashItem[] }) {
  const t = getTranslator(editor);
  return (
    <Popover
      icon={Plus}
      title={t("insert")}
      label={t("insert")}
      caret
      disabled={!editor.isEditable}
    >
      {(close) => (
        <div className="ce-menu ce-insert-menu">
          {items.map((item) => (
            <MenuItem
              key={item.id}
              icon={item.icon}
              label={resolveText(item.title, t)}
              description={resolveText(item.description, t)}
              onSelect={() => {
                close();
                const { from } = editor.state.selection;
                item.command({ editor, range: { from, to: from } });
              }}
            />
          ))}
        </div>
      )}
    </Popover>
  );
}

function GroupView({
  group,
  editor,
  insertItems,
}: {
  group: Group;
  editor: Editor;
  insertItems: SlashItem[];
}) {
  return (
    <div className="ce-toolbar-group" data-group={group.name}>
      {group.items.map((item) => (
        <span key={item.id} className="ce-toolbar-item">
          {item.render({ editor })}
        </span>
      ))}
      {group.name === "insertMenu" && <InsertMenu editor={editor} items={insertItems} />}
    </div>
  );
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/**
 * Renders every toolbar item registered by the editor's features, grouped and separated. Groups that
 * do not fit on one line move, from the end, into a "More" menu.
 */
export function Toolbar({ className, insertMenu = true, label }: ToolbarProps) {
  const { editor } = useCurrentEditor();
  // Re-render on every transaction so active / disabled states stay current.
  useEditorState({ editor, selector: (ctx) => ctx.transactionNumber });
  useTooltips();

  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(Number.POSITIVE_INFINITY);
  // Bumped on resize, so the measuring effect below runs again.
  const [, setResizes] = useState(0);

  // How many groups fit, measured on an invisible copy of the full toolbar. Runs after every render
  // (labels change width with the selection and the locale); setting the same count does nothing.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure) return;
    const groups = Array.from(measure.querySelectorAll<HTMLElement>(":scope > .ce-toolbar-group"));
    const flowWidths = groups
      .filter((g) => !PINNED.has(g.dataset.group ?? ""))
      .map((g) => g.offsetWidth);
    const pinnedWidth = sum(
      groups.filter((g) => PINNED.has(g.dataset.group ?? "")).map((g) => g.offsetWidth),
    );
    const moreWidth =
      measure.querySelector<HTMLElement>(":scope > .ce-toolbar-more")?.offsetWidth ?? 0;
    const style = getComputedStyle(root);
    const available =
      root.clientWidth -
      parseFloat(style.paddingLeft || "0") -
      parseFloat(style.paddingRight || "0");

    let count = flowWidths.length;
    if (available > 0 && sum(flowWidths) + pinnedWidth > available) {
      let used = pinnedWidth + moreWidth;
      count = 0;
      while (count < flowWidths.length && used + flowWidths[count] <= available) {
        used += flowWidths[count++];
      }
    }
    setShown(count);
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    // The toolbar's width, and the measuring copy's: its content grows when fonts load or texts change.
    const observer = new ResizeObserver(() => setResizes((count) => count + 1));
    observer.observe(root);
    if (measureRef.current) observer.observe(measureRef.current);
    return () => observer.disconnect();
  }, [editor]);

  if (!editor) return null;
  const t = getTranslator(editor);
  const features = getFeatures(editor);

  // Block insertions, plus basic blocks that have a button in the "insert" group (quote, divider).
  const insertButtons = new Set(
    features.toolbar.filter((item) => (item.group ?? "insert") === "insert").map((item) => item.id),
  );
  const insertItems = insertMenu
    ? features.slash.filter((item) => item.group !== "Basic" || insertButtons.has(item.id))
    : [];
  const collapsed = new Set(insertItems.map((item) => item.id));
  const items = features.toolbar.filter((item) => !collapsed.has(item.id));

  const groups: Group[] = [];
  for (const item of items) {
    const name = item.group ?? "insert";
    const last = groups[groups.length - 1];
    if (last?.name === name) last.items.push(item);
    else groups.push({ name, items: [item] });
  }
  if (insertItems.length) {
    const ioIndex = groups.findIndex((group) => group.name === "io");
    groups.splice(ioIndex === -1 ? groups.length : ioIndex, 0, { name: "insertMenu", items: [] });
  }

  const flow = groups.filter((group) => !PINNED.has(group.name));
  const pinned = groups.filter((group) => PINNED.has(group.name));
  const visible = flow.slice(0, shown);
  const hidden = flow.slice(shown);
  const render = (group: Group) => (
    <GroupView key={group.name} group={group} editor={editor} insertItems={insertItems} />
  );
  const more = (
    <div className="ce-toolbar-more">
      <Popover icon={Ellipsis} title={t("more")} align="end">
        {() => <div className="ce-toolbar-overflow">{hidden.map(render)}</div>}
      </Popover>
    </div>
  );

  return (
    <div
      ref={rootRef}
      className={["ce-toolbar", className].filter(Boolean).join(" ")}
      role="toolbar"
      aria-label={label ?? t("toolbarLabel")}
    >
      {visible.map(render)}
      {pinned.filter((group) => group.name !== "io").map(render)}
      {hidden.length > 0 && more}
      {pinned.filter((group) => group.name === "io").map(render)}
      {/* Invisible full copy, only for measuring what fits. */}
      <div
        ref={(element) => {
          measureRef.current = element;
          element?.setAttribute("inert", "");
        }}
        className="ce-toolbar-measure"
        aria-hidden="true"
      >
        {groups.map(render)}
        {more}
      </div>
    </div>
  );
}
