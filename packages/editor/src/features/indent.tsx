import { Extension, type CommandProps, type Editor } from "@tiptap/core";
import { ListIndentDecrease, ListIndentIncrease } from "lucide-react";

import { ToolbarButton } from "../components/ToolbarButton";
import { getTranslator } from "../core/i18n";
import { defineFeature } from "../core/registry";

export interface IndentOptions {
  /** Deepest indent level. Default 8. */
  max?: number;
  /** Block types that can be indented. Default paragraph and heading. */
  types?: string[];
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockIndent: {
      /** Indent: a list item moves into the item above it, a paragraph or heading moves right. */
      indent: () => ReturnType;
      /** Outdent: the reverse of `indent`. */
      outdent: () => ReturnType;
    };
  }
}

const LIST_ITEMS = ["listItem", "taskItem"];

/** Width of one indent level. `cheese-editor/render` writes the same. */
export const INDENT_STEP_EM = 2;

const levelOf = (value: unknown, max: number) => {
  const level =
    typeof value === "number" ? value : typeof value === "string" ? Number.parseInt(value, 10) : 0;
  return Number.isInteger(level) ? Math.min(Math.max(level, 0), max) : 0;
};

function inListItem(editor: Editor) {
  return LIST_ITEMS.some((type) => editor.isActive(type));
}

/**
 * Indent levels on paragraphs and headings, saved as `data-indent="2"` with a matching
 * `margin-left`. Inside a list, indent and outdent nest the item instead. Tab and Shift-Tab work
 * outside lists, tables and code blocks.
 */
export const BlockIndent = Extension.create<{ max: number; types: string[] }>({
  name: "blockIndent",

  addOptions() {
    return { max: 8, types: ["paragraph", "heading"] };
  },

  addGlobalAttributes() {
    const { max, types } = this.options;
    return [
      {
        types,
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => levelOf(element.getAttribute("data-indent"), max),
            renderHTML: (attributes) => {
              const level = levelOf(attributes.indent, max);
              return level
                ? { "data-indent": level, style: `margin-left: ${level * INDENT_STEP_EM}em` }
                : {};
            },
          },
        },
      },
    ];
  },

  addCommands() {
    const shift =
      (delta: number) =>
      () =>
      ({ editor, state, tr, commands }: CommandProps) => {
        // `commands`, not `editor.commands`: inside `can()` it only checks.
        const item = LIST_ITEMS.find((name) => editor.isActive(name));
        if (item) return delta > 0 ? commands.sinkListItem(item) : commands.liftListItem(item);
        const { from, to } = state.selection;
        let changed = false;
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (!this.options.types.includes(node.type.name)) return true;
          const current = levelOf(node.attrs.indent, this.options.max);
          const next = Math.min(Math.max(current + delta, 0), this.options.max);
          if (next !== current) {
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
            changed = true;
          }
          return false;
        });
        return changed;
      };
    return {
      indent: shift(1),
      outdent: shift(-1),
    };
  },

  addKeyboardShortcuts() {
    const free = () =>
      !inListItem(this.editor) &&
      !this.editor.isActive("table") &&
      !this.editor.isActive("codeBlock");
    return {
      Tab: () => free() && this.editor.commands.indent(),
      "Shift-Tab": () => free() && this.editor.commands.outdent(),
    };
  },
});

/** Indent and outdent buttons (paragraphs, headings and list items). */
export function indent(options: IndentOptions = {}) {
  const { max = 8, types = ["paragraph", "heading"] } = options;
  return defineFeature({
    name: "indent",
    extensions: [BlockIndent.configure({ max, types })],
    toolbar: [
      {
        id: "outdent",
        group: "list",
        order: 10,
        render: ({ editor }) => (
          <ToolbarButton
            icon={ListIndentDecrease}
            title={getTranslator(editor)("outdent")}
            shortcut="Shift-Tab"
            disabled={!editor.isEditable || !editor.can().outdent()}
            onClick={() => editor.chain().focus().outdent().run()}
          />
        ),
      },
      {
        id: "indent",
        group: "list",
        order: 11,
        render: ({ editor }) => (
          <ToolbarButton
            icon={ListIndentIncrease}
            title={getTranslator(editor)("indent")}
            shortcut="Tab"
            disabled={!editor.isEditable || !editor.can().indent()}
            onClick={() => editor.chain().focus().indent().run()}
          />
        ),
      },
    ],
  });
}
