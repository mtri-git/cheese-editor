import type { Editor } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import TextAlign from "@tiptap/extension-text-align";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import StarterKit, { type StarterKitOptions } from "@tiptap/starter-kit";
import {
  Baseline,
  Bold,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Link,
  List,
  ListOrdered,
  ListTodo,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  TextAlignCenter,
  TextAlignEnd,
  TextAlignJustify,
  TextAlignStart,
  Underline,
  Undo2,
} from "lucide-react";
import { useState, type CSSProperties } from "react";

import { MenuItem, Popover, UrlForm } from "../components/Popover";
import { ToolbarButton } from "../components/ToolbarButton";
import { getTranslator, type MessageKey } from "../core/i18n";
import { defineFeature } from "../core/registry";
import type { EditorFeature, IconComponent, SlashItem, ToolbarItem } from "../core/types";
import { markdown, type MarkdownFeatureOptions } from "./markdown";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface BasicKitOptions {
  /** Heading levels, or false to disable headings. Default [1, 2, 3]. */
  heading?: HeadingLevel[] | false;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
  link?: boolean;
  blockquote?: boolean;
  horizontalRule?: boolean;
  lists?: boolean;
  taskList?: boolean;
  textAlign?: boolean;
  color?: boolean;
  history?: boolean;
  /** Markdown import / export / paste. Default true. */
  markdown?: boolean | MarkdownFeatureOptions;
  /** Override the default color palette. */
  colors?: string[];
}

const DEFAULT_COLORS = [
  "#000000",
  "#4b5563",
  "#9ca3af",
  "#dc2626",
  "#ea580c",
  "#ca8a04",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#db2777",
];

const HEADING_ICONS: Partial<Record<HeadingLevel, IconComponent>> = {
  1: Heading1,
  2: Heading2,
  3: Heading3,
};

function toggleButton(
  id: string,
  group: string,
  icon: IconComponent,
  title: MessageKey,
  run: (editor: Editor) => void,
  isActive: (editor: Editor) => boolean,
  shortcut?: string,
): ToolbarItem {
  return {
    id,
    group,
    render: ({ editor }) => (
      <ToolbarButton
        icon={icon}
        title={getTranslator(editor)(title)}
        shortcut={shortcut}
        active={isActive(editor)}
        disabled={!editor.isEditable}
        onClick={() => run(editor)}
      />
    ),
  };
}

/**
 * The URL of the link and whether it opens a new tab. A link has no `target` and no `rel` unless it
 * opens a new tab: no `nofollow`, which would tell search engines to ignore a site's own links.
 */
function LinkForm({ editor, close }: { editor: Editor; close: () => void }) {
  const t = getTranslator(editor);
  const current = editor.getAttributes("link");
  const [newTab, setNewTab] = useState(current.target === "_blank");
  return (
    <div className="ce-link-form">
      <UrlForm
        initial={current.href ?? ""}
        submitLabel={t("apply")}
        onSubmit={(href) => {
          const chain = editor.chain().focus().extendMarkRange("link");
          if (href) {
            chain
              .setLink({
                href,
                target: newTab ? "_blank" : null,
                rel: newTab ? "noopener noreferrer" : null,
              })
              .run();
          } else chain.unsetLink().run();
          close();
        }}
      />
      <label className="ce-checkbox">
        <input
          type="checkbox"
          checked={newTab}
          onChange={(event) => setNewTab(event.target.checked)}
        />
        {t("linkNewTab")}
      </label>
    </div>
  );
}

function LinkPopover({ editor }: { editor: Editor }) {
  return (
    <Popover icon={Link} title={getTranslator(editor)("link")} active={editor.isActive("link")}>
      {(close) => <LinkForm editor={editor} close={close} />}
    </Popover>
  );
}

/** The color each color button applies when clicked, per editor: the last one picked. */
const lastColors = new WeakMap<Editor, Record<string, string>>();

/**
 * A split button: the left half applies the last color picked (shown under the icon), the caret
 * opens the palette.
 */
function ColorButton({
  editor,
  id,
  icon,
  title,
  colors,
  initial,
  current,
  apply,
  clear,
}: {
  editor: Editor;
  id: string;
  icon: IconComponent;
  title: string;
  colors: string[];
  initial: string;
  current?: string;
  apply: (color: string) => void;
  clear: () => void;
}) {
  const t = getTranslator(editor);
  const remembered = lastColors.get(editor) ?? {};
  const last = remembered[id] ?? initial;
  const pick = (color: string) => {
    lastColors.set(editor, { ...remembered, [id]: color });
    apply(color);
  };
  return (
    <span className="ce-split">
      <ToolbarButton
        icon={icon}
        title={title}
        active={current === last}
        disabled={!editor.isEditable}
        className="ce-btn-indicator ce-split-main"
        style={{ "--ce-indicator": last } as CSSProperties}
        onClick={() => pick(last)}
      />
      <Popover
        title={`${title}: ${t("colorPicker")}`}
        caret
        className="ce-split-caret"
        disabled={!editor.isEditable}
      >
        {(close) => (
          <div className="ce-colors">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                className={["ce-color", current === color && "is-active"].filter(Boolean).join(" ")}
                style={{ background: color }}
                title={color}
                aria-label={color}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  pick(color);
                  close();
                }}
              />
            ))}
            <button
              type="button"
              className="ce-btn ce-btn-text ce-colors-reset"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                clear();
                close();
              }}
            >
              {t("colorReset")}
            </button>
          </div>
        )}
      </Popover>
    </span>
  );
}

/**
 * The default set of features: StarterKit-based formatting, lists, links, colors,
 * alignment, history and markdown import/export.
 */
export function basicKit(options: BasicKitOptions = {}): EditorFeature[] {
  const on = (key: keyof BasicKitOptions) => options[key] !== false;
  const levels = options.heading === false ? [] : (options.heading ?? [1, 2, 3]);
  const colors = options.colors ?? DEFAULT_COLORS;
  const features: EditorFeature[] = [];

  const starter: Partial<StarterKitOptions> = {
    codeBlock: false,
    heading: levels.length ? { levels } : false,
    bold: on("bold") ? undefined : false,
    italic: on("italic") ? undefined : false,
    underline: on("underline") ? undefined : false,
    strike: on("strike") ? undefined : false,
    code: on("code") ? undefined : false,
    blockquote: on("blockquote") ? undefined : false,
    horizontalRule: on("horizontalRule") ? undefined : false,
    bulletList: on("lists") ? undefined : false,
    orderedList: on("lists") ? undefined : false,
    undoRedo: on("history") ? undefined : false,
    link: on("link")
      ? {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          // Tiptap's default is target="_blank" rel="noopener noreferrer nofollow" on every link.
          HTMLAttributes: { target: null, rel: null },
        }
      : false,
  };
  features.push(defineFeature({ name: "starterKit", extensions: [StarterKit.configure(starter)] }));

  if (on("history")) {
    features.push(
      defineFeature({
        name: "history",
        toolbar: [
          {
            id: "undo",
            group: "history",
            render: ({ editor }) => (
              <ToolbarButton
                icon={Undo2}
                title={getTranslator(editor)("undo")}
                shortcut="Mod-Z"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
              />
            ),
          },
          {
            id: "redo",
            group: "history",
            render: ({ editor }) => (
              <ToolbarButton
                icon={Redo2}
                title={getTranslator(editor)("redo")}
                shortcut="Mod-Shift-Z"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
              />
            ),
          },
        ],
      }),
    );
  }

  if (levels.length) {
    const currentLabel = (editor: Editor) => {
      const t = getTranslator(editor);
      const level = levels.find((l) => editor.isActive("heading", { level: l }));
      return level ? t("heading", { level }) : t("paragraph");
    };
    features.push(
      defineFeature({
        name: "heading",
        toolbar: [
          {
            id: "heading",
            group: "block",
            render: ({ editor }) => (
              <Popover
                title={getTranslator(editor)("textStyle")}
                label={currentLabel(editor)}
                caret
              >
                {(close) => (
                  <div className="ce-menu">
                    <MenuItem
                      icon={Pilcrow}
                      label={getTranslator(editor)("paragraph")}
                      active={editor.isActive("paragraph")}
                      onSelect={() => {
                        editor.chain().focus().setParagraph().run();
                        close();
                      }}
                    />
                    {levels.map((level) => (
                      <MenuItem
                        key={level}
                        icon={HEADING_ICONS[level]}
                        label={getTranslator(editor)("heading", { level })}
                        active={editor.isActive("heading", { level })}
                        onSelect={() => {
                          editor.chain().focus().toggleHeading({ level }).run();
                          close();
                        }}
                      />
                    ))}
                  </div>
                )}
              </Popover>
            ),
          },
        ],
        slash: [
          {
            id: "paragraph",
            title: (t) => t("text"),
            description: (t) => t("textDescription"),
            icon: Pilcrow,
            group: "Basic",
            keywords: ["p", "paragraph"],
            command: ({ editor, range }) =>
              editor.chain().focus().deleteRange(range).setParagraph().run(),
          },
          ...levels.map((level): SlashItem => ({
            id: `heading${level}`,
            title: (t) => t("heading", { level }),
            icon: HEADING_ICONS[level],
            group: "Basic",
            keywords: [`h${level}`, "title", "tieu de"],
            command: ({ editor, range }) =>
              editor.chain().focus().deleteRange(range).setNode("heading", { level }).run(),
          })),
        ],
      }),
    );
  }

  const marks: ToolbarItem[] = [];
  if (on("bold"))
    marks.push(
      toggleButton(
        "bold",
        "format",
        Bold,
        "bold",
        (e) => e.chain().focus().toggleBold().run(),
        (e) => e.isActive("bold"),
        "Mod-B",
      ),
    );
  if (on("italic"))
    marks.push(
      toggleButton(
        "italic",
        "format",
        Italic,
        "italic",
        (e) => e.chain().focus().toggleItalic().run(),
        (e) => e.isActive("italic"),
        "Mod-I",
      ),
    );
  if (on("underline"))
    marks.push(
      toggleButton(
        "underline",
        "format",
        Underline,
        "underline",
        (e) => e.chain().focus().toggleUnderline().run(),
        (e) => e.isActive("underline"),
        "Mod-U",
      ),
    );
  if (on("strike"))
    marks.push(
      toggleButton(
        "strike",
        "format",
        Strikethrough,
        "strike",
        (e) => e.chain().focus().toggleStrike().run(),
        (e) => e.isActive("strike"),
        "Mod-Shift-S",
      ),
    );
  if (on("code"))
    marks.push(
      toggleButton(
        "code",
        "format",
        Code,
        "code",
        (e) => e.chain().focus().toggleCode().run(),
        (e) => e.isActive("code"),
        "Mod-E",
      ),
    );
  if (on("link"))
    marks.push({
      id: "link",
      group: "format",
      render: ({ editor }) => <LinkPopover editor={editor} />,
    });
  marks.push(
    toggleButton(
      "clearFormat",
      "format",
      RemoveFormatting,
      "clearFormatting",
      (e) => e.chain().focus().unsetAllMarks().clearNodes().run(),
      () => false,
    ),
  );

  features.push(
    defineFeature({
      name: "marks",
      toolbar: marks,
      bubble: [
        {
          id: "text",
          fallback: true,
          shouldShow: ({ editor }) => {
            const { selection } = editor.state;
            return !selection.empty && !("node" in selection) && !editor.isActive("codeBlock");
          },
          render: ({ editor }) => (
            <>
              {marks
                .filter((item) => item.id !== "clearFormat")
                .map((item) => (
                  <span key={item.id}>{item.render({ editor })}</span>
                ))}
            </>
          ),
        },
      ],
    }),
  );

  if (on("color")) {
    features.push(
      defineFeature({
        name: "color",
        extensions: [TextStyle, Color, Highlight.configure({ multicolor: true })],
        toolbar: [
          {
            id: "textColor",
            group: "color",
            render: ({ editor }) => (
              <ColorButton
                editor={editor}
                id="textColor"
                initial={colors[3] ?? colors[0]}
                icon={Baseline}
                title={getTranslator(editor)("textColor")}
                colors={colors}
                current={editor.getAttributes("textStyle").color}
                apply={(color) => editor.chain().focus().setColor(color).run()}
                clear={() => editor.chain().focus().unsetColor().run()}
              />
            ),
          },
          {
            id: "highlight",
            group: "color",
            render: ({ editor }) => (
              <ColorButton
                editor={editor}
                id="highlight"
                initial={`${colors[5] ?? colors[0]}40`}
                icon={Highlighter}
                title={getTranslator(editor)("highlight")}
                colors={colors.map((c) => `${c}40`)}
                current={editor.getAttributes("highlight").color}
                apply={(color) => editor.chain().focus().setHighlight({ color }).run()}
                clear={() => editor.chain().focus().unsetHighlight().run()}
              />
            ),
          },
        ],
      }),
    );
  }

  if (on("textAlign")) {
    const aligns = [
      { value: "left", icon: TextAlignStart, label: "alignLeft" },
      { value: "center", icon: TextAlignCenter, label: "alignCenter" },
      { value: "right", icon: TextAlignEnd, label: "alignRight" },
      { value: "justify", icon: TextAlignJustify, label: "alignJustify" },
    ] satisfies { value: string; icon: IconComponent; label: MessageKey }[];
    features.push(
      defineFeature({
        name: "textAlign",
        extensions: [TextAlign.configure({ types: ["heading", "paragraph"] })],
        toolbar: [
          {
            id: "textAlign",
            group: "align",
            render: ({ editor }) => {
              const t = getTranslator(editor);
              const current =
                aligns.find((a) => editor.isActive({ textAlign: a.value })) ?? aligns[0];
              return (
                <Popover icon={current.icon} title={t("alignment")} caret>
                  {(close) => (
                    <div className="ce-menu">
                      {aligns.map((align) => (
                        <MenuItem
                          key={align.value}
                          icon={align.icon}
                          label={t(align.label)}
                          active={current.value === align.value}
                          onSelect={() => {
                            editor.chain().focus().setTextAlign(align.value).run();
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
      }),
    );
  }

  if (on("lists")) {
    features.push(
      defineFeature({
        name: "lists",
        toolbar: [
          toggleButton(
            "bulletList",
            "list",
            List,
            "bulletList",
            (e) => e.chain().focus().toggleBulletList().run(),
            (e) => e.isActive("bulletList"),
            "Mod-Shift-8",
          ),
          toggleButton(
            "orderedList",
            "list",
            ListOrdered,
            "orderedList",
            (e) => e.chain().focus().toggleOrderedList().run(),
            (e) => e.isActive("orderedList"),
            "Mod-Shift-7",
          ),
        ],
        slash: [
          {
            id: "bulletList",
            title: (t) => t("bulletList"),
            icon: List,
            group: "Basic",
            keywords: ["ul", "list"],
            command: ({ editor, range }) =>
              editor.chain().focus().deleteRange(range).toggleBulletList().run(),
          },
          {
            id: "orderedList",
            title: (t) => t("orderedList"),
            icon: ListOrdered,
            group: "Basic",
            keywords: ["ol", "list"],
            command: ({ editor, range }) =>
              editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
          },
        ],
      }),
    );
  }

  if (on("taskList")) {
    features.push(
      defineFeature({
        name: "taskList",
        extensions: [TaskList, TaskItem.configure({ nested: true })],
        toolbar: [
          toggleButton(
            "taskList",
            "list",
            ListTodo,
            "taskList",
            (e) => e.chain().focus().toggleTaskList().run(),
            (e) => e.isActive("taskList"),
            "Mod-Shift-9",
          ),
        ],
        slash: [
          {
            id: "taskList",
            title: (t) => t("taskList"),
            icon: ListTodo,
            group: "Basic",
            keywords: ["todo", "checkbox"],
            command: ({ editor, range }) =>
              editor.chain().focus().deleteRange(range).toggleTaskList().run(),
          },
        ],
      }),
    );
  }

  if (on("blockquote") || on("horizontalRule")) {
    const toolbar: ToolbarItem[] = [];
    const slash: SlashItem[] = [];
    if (on("blockquote")) {
      toolbar.push(
        toggleButton(
          "blockquote",
          "insert",
          Quote,
          "quote",
          (e) => e.chain().focus().toggleBlockquote().run(),
          (e) => e.isActive("blockquote"),
          "Mod-Shift-B",
        ),
      );
      slash.push({
        id: "blockquote",
        title: (t) => t("quote"),
        icon: Quote,
        group: "Basic",
        keywords: ["blockquote"],
        command: ({ editor, range }) =>
          editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
      });
    }
    if (on("horizontalRule")) {
      toolbar.push(
        toggleButton(
          "horizontalRule",
          "insert",
          Minus,
          "divider",
          (e) => e.chain().focus().setHorizontalRule().run(),
          () => false,
        ),
      );
      slash.push({
        id: "horizontalRule",
        title: (t) => t("divider"),
        icon: Minus,
        group: "Basic",
        keywords: ["hr", "line"],
        command: ({ editor, range }) =>
          editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
      });
    }
    features.push(defineFeature({ name: "blocks", toolbar, slash }));
  }

  if (options.markdown !== false) {
    features.push(markdown(typeof options.markdown === "object" ? options.markdown : {}));
  }

  return features;
}
