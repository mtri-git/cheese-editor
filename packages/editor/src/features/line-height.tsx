import { Extension } from "@tiptap/core";
import { UnfoldVertical } from "lucide-react";

import { MenuItem, Popover } from "../components/Popover";
import { getTranslator } from "../core/i18n";
import { defineFeature } from "../core/registry";

export interface LineHeightOptions {
  /** Line heights offered (unitless CSS values). Default 1, 1.15, 1.5, 2. */
  values?: string[];
  /** Block types that take a line height. Default paragraph and heading. */
  types?: string[];
}

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockLineHeight: {
      /** Set the line height of the selected paragraphs and headings. */
      setLineHeight: (value: string) => ReturnType;
      unsetLineHeight: () => ReturnType;
    };
  }
}

const LINE_HEIGHT = /^\d(?:\.\d{1,2})?$/;

/** `line-height` on whole blocks (paragraphs, headings), saved as `style="line-height: 1.5"`. */
export const BlockLineHeight = Extension.create<{ types: string[] }>({
  name: "blockLineHeight",

  addOptions() {
    return { types: ["paragraph", "heading"] };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => {
              const value = element.style.lineHeight;
              return LINE_HEIGHT.test(value) ? value : null;
            },
            renderHTML: (attributes) =>
              typeof attributes.lineHeight === "string" && LINE_HEIGHT.test(attributes.lineHeight)
                ? { style: `line-height: ${attributes.lineHeight}` }
                : {},
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setLineHeight:
        (value) =>
        ({ commands }) =>
          LINE_HEIGHT.test(value) &&
          this.options.types
            .map((type) => commands.updateAttributes(type, { lineHeight: value }))
            .some(Boolean),
      unsetLineHeight:
        () =>
        ({ commands }) =>
          this.options.types
            .map((type) => commands.resetAttributes(type, "lineHeight"))
            .some(Boolean),
    };
  },
});

/** Line spacing dropdown for paragraphs and headings. */
export function lineHeight(options: LineHeightOptions = {}) {
  const values = options.values ?? ["1", "1.15", "1.5", "2"];
  const types = options.types ?? ["paragraph", "heading"];
  return defineFeature({
    name: "lineHeight",
    extensions: [BlockLineHeight.configure({ types })],
    toolbar: [
      {
        id: "lineHeight",
        group: "align",
        order: 1,
        render: ({ editor }) => {
          const t = getTranslator(editor);
          const current = types
            .map((type) => editor.getAttributes(type).lineHeight as string | null | undefined)
            .find(Boolean);
          return (
            <Popover
              icon={UnfoldVertical}
              title={t("lineHeight")}
              caret
              disabled={!editor.isEditable}
            >
              {(close) => (
                <div className="ce-menu">
                  <MenuItem
                    label={t("fontDefault")}
                    active={!current}
                    onSelect={() => {
                      editor.chain().focus().unsetLineHeight().run();
                      close();
                    }}
                  />
                  {values.map((value) => (
                    <MenuItem
                      key={value}
                      label={value}
                      active={current === value}
                      onSelect={() => {
                        editor.chain().focus().setLineHeight(value).run();
                        close();
                      }}
                    />
                  ))}
                </div>
              )}
            </Popover>
          );
        },
      },
    ],
  });
}
