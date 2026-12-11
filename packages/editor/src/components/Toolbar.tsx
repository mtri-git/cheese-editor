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
  /**
   * Most rows of buttons. Groups fill the rows in order; only what fits in none of them goes into the
   * "More" menu. Default 1.
   */
  rows?: number;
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
    // Opens to the left: the menu sits at the end of the toolbar, so a panel opening to the right
    // would overflow a narrow editor.
    <Popover
      icon={Plus}
      title={t("insert")}
      label={t("insert")}
      caret
      align="end"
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

/** Width of the divider a group draws before itself (`::before`), 0 when it has none. */
function dividerWidth(group: HTMLElement) {
  const before = getComputedStyle(group, "::before");
  if (before.display === "none" || before.content === "none" || before.content === "normal")
    return 0;
  return (
    (parseFloat(before.width) || 0) +
    (parseFloat(before.marginLeft) || 0) +
    (parseFloat(before.marginRight) || 0)
  );
}

export interface ToolbarLayoutInput {
  /** Width of each group that can move into "More", in order, each with its divider. */
  flow: number[];
  /** Width of the divider included in each `flow` width (dropped when the group starts a row). */
  dividers: number[];
  /** Width of the groups always shown at the end of the last row (Insert, import / export). */
  pinned: number;
  /** Width of the "More" button. */
  more: number;
  /** Width available for one row. */
  available: number;
  rows: number;
}

/**
 * Which groups go on which row: the index of the first group of every row, and how many groups are
 * shown at all (the rest go into "More"). Groups fill the rows in order; the last row also holds the
 * pinned groups, and the "More" button when something is left over.
 */
export function layoutToolbar({
  flow,
  dividers,
  pinned,
  more,
  available,
  rows,
}: ToolbarLayoutInput): { shown: number; rowStarts: number[] } {
  const maxRows = Math.max(1, Math.floor(rows));
  const rowStarts = [0];
  if (!(available > 0)) return { shown: flow.length, rowStarts };

  let index = 0;
  let used = 0;
  while (index < flow.length) {
    const first = index === rowStarts[rowStarts.length - 1];
    const width = flow[index] - (first ? dividers[index] : 0);
    const lastRow = rowStarts.length === maxRows;
    // On the last row, keep room for what follows the groups.
    const after = lastRow ? pinned + (index + 1 < flow.length ? more : 0) : 0;
    if (used + width + after <= available || (first && !lastRow)) {
      used += width;
      index++;
      continue;
    }
    if (lastRow) break;
    rowStarts.push(index);
    used = 0;
  }
  // Pinned groups that no longer fit after the last group still go on the last row, as with one row.
  return { shown: index, rowStarts };
}

/**
 * Renders every toolbar item registered by the editor's features, grouped and separated. Groups that
 * do not fit on the rows (one by default) move, from the end, into a "More" menu.
 */
export function Toolbar({ className, insertMenu = true, label, rows = 1 }: ToolbarProps) {
  const { editor } = useCurrentEditor();
  // Re-render on every transaction so active / disabled states stay current.
  useEditorState({ editor, selector: (ctx) => ctx.transactionNumber });
  useTooltips();

  const rootRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(Number.POSITIVE_INFINITY);
  // Index of the first group of every row after the first, as a string so that setting the same
  // layout again does not re-render.
  const [rowBreaks, setRowBreaks] = useState("");
  // Bumped on resize, so the measuring effect below runs again.
  const [, setResizes] = useState(0);

  // How many groups fit, measured on an invisible copy of the full toolbar. Runs after every render
  // (labels change width with the selection and the locale); setting the same count does nothing.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const measure = measureRef.current;
    if (!root || !measure) return;
    const groups = Array.from(measure.querySelectorAll<HTMLElement>(":scope > .ce-toolbar-group"));
    const flowGroups = groups.filter((g) => !PINNED.has(g.dataset.group ?? ""));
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

    const layout = layoutToolbar({
      flow: flowGroups.map((g) => g.offsetWidth),
      // Only needed when a group can start a row other than the first.
      dividers: flowGroups.map((g) => (rows > 1 ? dividerWidth(g) : 0)),
      pinned: pinnedWidth,
      more: moreWidth,
      available,
      rows,
    });
    setShown(layout.shown);
    setRowBreaks(layout.rowStarts.slice(1).join(","));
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

  const tail = (
    <>
      {pinned.filter((group) => group.name !== "io").map(render)}
      {hidden.length > 0 && more}
      {pinned.filter((group) => group.name === "io").map(render)}
    </>
  );

  // Rows: split the shown groups where the measured layout starts a new row.
  const starts = [
    0,
    ...(rows > 1 && rowBreaks ? rowBreaks.split(",").map(Number) : []).filter(
      (start) => start > 0 && start < visible.length,
    ),
  ];
  const rowGroups = starts.map((start, i) => visible.slice(start, starts[i + 1]));

  return (
    <div
      ref={rootRef}
      className={["ce-toolbar", rows > 1 && "ce-toolbar-rows", className].filter(Boolean).join(" ")}
      role="toolbar"
      aria-label={label ?? t("toolbarLabel")}
    >
      {rows > 1 ? (
        rowGroups.map((row, i) => (
          <div key={i} className="ce-toolbar-row">
            {row.map(render)}
            {i === rowGroups.length - 1 && tail}
          </div>
        ))
      ) : (
        <>
          {visible.map(render)}
          {tail}
        </>
      )}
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
