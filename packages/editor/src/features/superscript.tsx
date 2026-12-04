import { Mark, mergeAttributes } from "@tiptap/core";
import { Subscript as SubscriptIcon, Superscript as SuperscriptIcon } from "lucide-react";

import { ToolbarButton } from "../components/ToolbarButton";
import { getTranslator, type MessageKey } from "../core/i18n";
import { defineFeature } from "../core/registry";
import type { IconComponent } from "../core/types";

/** A `<sup>` or `<sub>` mark. The two exclude each other. */
function scriptMark(name: "superscript" | "subscript", tag: "sup" | "sub", shortcut: string) {
  const other = name === "superscript" ? "subscript" : "superscript";
  return Mark.create({
    name,
    excludes: other,
    parseHTML: () => [{ tag }],
    renderHTML: ({ HTMLAttributes }) => [tag, mergeAttributes(HTMLAttributes), 0],
    // Markdown has no syntax for these: written as HTML, which markdown import reads back.
    renderMarkdown: (node, helpers) => `<${tag}>${helpers.renderChildren(node)}</${tag}>`,
    addKeyboardShortcuts() {
      return { [shortcut]: () => this.editor.commands.toggleMark(name) };
    },
  });
}

export const Superscript = scriptMark("superscript", "sup", "Mod-.");
export const Subscript = scriptMark("subscript", "sub", "Mod-,");

function scriptFeature(
  name: "superscript" | "subscript",
  extension: Mark,
  icon: IconComponent,
  title: MessageKey,
  shortcut: string,
) {
  return defineFeature({
    name,
    extensions: [extension],
    toolbar: [
      {
        id: name,
        group: "format",
        order: 1,
        render: ({ editor }) => (
          <ToolbarButton
            icon={icon}
            title={getTranslator(editor)(title)}
            shortcut={shortcut}
            active={editor.isActive(name)}
            disabled={!editor.isEditable}
            onClick={() => editor.chain().focus().toggleMark(name).run()}
          />
        ),
      },
    ],
  });
}

/** Superscript (`x²`), `Mod-.`. Saved as `<sup>`. */
export const superscript = () =>
  scriptFeature("superscript", Superscript, SuperscriptIcon, "superscript", "Mod-.");

/** Subscript (`H₂O`), `Mod-,`. Saved as `<sub>`. */
export const subscript = () =>
  scriptFeature("subscript", Subscript, SubscriptIcon, "subscript", "Mod-,");
