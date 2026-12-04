import type { Editor } from "@tiptap/core";
import { FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { ALargeSmall, CaseSensitive } from "lucide-react";
import type { CSSProperties } from "react";

import { MenuItem, Popover } from "../components/Popover";
import { getTranslator, type MessageKey } from "../core/i18n";
import { defineFeature } from "../core/registry";
import type { IconComponent } from "../core/types";

export interface FontOption {
  /** Shown in the menu. */
  label: string;
  /** CSS value, e.g. `18px` or `Georgia, serif`. */
  value: string;
}

export interface FontSizeOptions {
  /** Sizes offered, as CSS lengths or `{ label, value }`. Default 12px to 36px. */
  sizes?: (string | FontOption)[];
}

export interface FontFamilyOptions {
  /** Fonts offered. Default: sans-serif, serif and monospace system stacks. */
  fonts?: FontOption[];
}

const DEFAULT_SIZES = ["12px", "14px", "16px", "18px", "20px", "24px", "30px", "36px"];

const DEFAULT_FONTS: FontOption[] = [
  { label: "Sans-serif", value: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { label: "Serif", value: 'Georgia, "Times New Roman", serif' },
  { label: "Monospace", value: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
];

const toOption = (value: string | FontOption): FontOption =>
  typeof value === "string" ? { label: value.replace(/px$/, ""), value } : value;

/** A dropdown that sets one `textStyle` attribute, with "Default" to remove it. */
function StyleMenu({
  editor,
  icon,
  title,
  attribute,
  options,
  set,
  unset,
  preview,
}: {
  editor: Editor;
  icon: IconComponent;
  title: MessageKey;
  attribute: string;
  options: FontOption[];
  set: (value: string) => void;
  unset: () => void;
  preview: (value: string) => CSSProperties;
}) {
  const t = getTranslator(editor);
  const current = editor.getAttributes("textStyle")[attribute] as string | undefined;
  const selected = options.find((option) => option.value === current);
  return (
    <Popover
      icon={icon}
      title={t(title)}
      // Only a chosen value is shown: "Default" twice side by side says nothing.
      label={selected?.label}
      caret
      disabled={!editor.isEditable}
      className="ce-style-menu"
    >
      {(close) => (
        <div className="ce-menu">
          <MenuItem
            label={t("fontDefault")}
            active={!current}
            onSelect={() => {
              unset();
              close();
            }}
          />
          {options.map((option) => (
            <MenuItem
              key={option.value}
              label={<span style={preview(option.value)}>{option.label}</span>}
              active={current === option.value}
              onSelect={() => {
                set(option.value);
                close();
              }}
            />
          ))}
        </div>
      )}
    </Popover>
  );
}

/** Font size dropdown. Saved as `<span style="font-size: 18px">`. */
export function fontSize(options: FontSizeOptions = {}) {
  const sizes = (options.sizes ?? DEFAULT_SIZES).map(toOption);
  return defineFeature({
    name: "fontSize",
    extensions: [TextStyle, FontSize],
    toolbar: [
      {
        id: "fontSize",
        group: "font",
        order: 2,
        render: ({ editor }) => (
          <StyleMenu
            editor={editor}
            icon={ALargeSmall}
            title="fontSize"
            attribute="fontSize"
            options={sizes}
            set={(value) => editor.chain().focus().setFontSize(value).run()}
            unset={() => editor.chain().focus().unsetFontSize().run()}
            preview={() => ({})}
          />
        ),
      },
    ],
  });
}

/** Font family dropdown. Saved as `<span style="font-family: ...">`. */
export function fontFamily(options: FontFamilyOptions = {}) {
  const fonts = options.fonts ?? DEFAULT_FONTS;
  return defineFeature({
    name: "fontFamily",
    extensions: [TextStyle, FontFamily],
    toolbar: [
      {
        id: "fontFamily",
        group: "font",
        order: 1,
        render: ({ editor }) => (
          <StyleMenu
            editor={editor}
            icon={CaseSensitive}
            title="fontFamily"
            attribute="fontFamily"
            options={fonts}
            set={(value) => editor.chain().focus().setFontFamily(value).run()}
            unset={() => editor.chain().focus().unsetFontFamily().run()}
            preview={(value) => ({ fontFamily: value })}
          />
        ),
      },
    ],
  });
}
