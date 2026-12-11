import type { AnyExtension, Content, Editor as TiptapEditor } from "@tiptap/core";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, EditorContext, useEditor, type UseEditorOptions } from "@tiptap/react";
import { useEffect, useMemo, useRef, type ReactNode } from "react";

import { createTranslator, I18n, type LocaleName, type Messages } from "../core/i18n";
import { FeatureRegistry, resolveFeatures } from "../core/registry";
import type { EditorFeature } from "../core/types";
import { BlockHandle } from "../extensions/BlockHandle";
import { SlashCommand } from "../extensions/SlashCommand";
import { BubbleMenus } from "./BubbleMenus";
import { Toolbar } from "./Toolbar";

export interface EditorProps {
  /** Features to enable. Read once on mount — keep the array stable (module scope or useMemo). */
  features: EditorFeature[];
  /** Extra raw Tiptap extensions. */
  extensions?: AnyExtension[];
  content?: Content;
  contentType?: "html" | "json" | "markdown";
  onChange?: (editor: TiptapEditor) => void;
  onReady?: (editor: TiptapEditor) => void;
  editable?: boolean;
  /** Language of the editor's own texts: "en" (default) or "vi". Can change while mounted. */
  locale?: LocaleName;
  /**
   * Texts that replace the locale's, by key (see `en` for the keys). Also how to add another language,
   * or texts for your own features: read them with `getTranslator(editor)("myKey")`.
   */
  messages?: Partial<Messages> & Record<string, string>;
  /** Defaults to the locale's "Type '/' for commands…". */
  placeholder?: string;
  toolbar?: boolean;
  /** Group image, table, callout, custom nodes... into one "Insert" dropdown. Default true. */
  insertMenu?: boolean;
  /** Most rows of toolbar buttons before the rest goes into the "More" menu. Default 1. */
  toolbarRows?: number;
  bubbleMenu?: boolean;
  slashCommand?: boolean;
  blockHandle?: boolean;
  className?: string;
  /** Rendered inside the editor context, below the content (status bar, word count...). */
  children?: ReactNode;
  /** Accessible name of the editing area, read by screen readers. Defaults to the locale's "Rich text editor". */
  label?: string;
  /** Accessible name of the toolbar. Defaults to the locale's "Formatting". */
  toolbarLabel?: string;
  /** Passed through to Tiptap's `useEditor`. Its `editorProps.attributes` are merged with the editor's own. */
  editorOptions?: Partial<UseEditorOptions>;
}

export function Editor({
  features,
  extensions: extraExtensions = [],
  content,
  contentType = "html",
  onChange,
  onReady,
  editable = true,
  locale = "en",
  messages,
  placeholder,
  toolbar = true,
  insertMenu = true,
  toolbarRows = 1,
  bubbleMenu = true,
  slashCommand = true,
  blockHandle = true,
  className,
  children,
  label,
  toolbarLabel,
  editorOptions,
}: EditorProps) {
  const callbacks = useRef({ onChange, onReady });
  callbacks.current = { onChange, onReady };

  // Read by the extensions while the editor runs, so a new locale, placeholder or label applies in place.
  const messagesKey = JSON.stringify(messages ?? {});
  const translate = useMemo(
    () => createTranslator(locale, messages),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, messagesKey],
  );
  const texts = useRef({ translate, placeholder, label });
  texts.current = { translate, placeholder, label };

  const extensions = useMemo(() => {
    const resolved = resolveFeatures(features);
    return [
      ...resolved.extensions,
      ...extraExtensions,
      FeatureRegistry.configure({ resolved }),
      I18n.configure({ translate: texts.current.translate }),
      Markdown,
      Placeholder.configure({
        placeholder: () => texts.current.placeholder ?? texts.current.translate("placeholder"),
      }),
      ...(slashCommand ? [SlashCommand] : []),
      ...(blockHandle ? [BlockHandle] : []),
    ];
    // Extensions are fixed for the lifetime of the editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The editing area gets a name and is announced as multiline. Attributes the caller passes in
  // `editorOptions.editorProps.attributes` (an object or a function) are added to these and win.
  const { editorProps: callerEditorProps, ...callerOptions } = editorOptions ?? {};
  const callerAttributes = callerEditorProps?.attributes;
  const ownAttributes = () => ({
    "aria-label": texts.current.label ?? texts.current.translate("editorLabel"),
    "aria-multiline": "true",
  });

  const editor = useEditor(
    {
      extensions,
      content,
      contentType,
      editable,
      onUpdate: ({ editor: updated }) => callbacks.current.onChange?.(updated),
      editorProps: {
        ...callerEditorProps,
        attributes:
          typeof callerAttributes === "function"
            ? (state) => ({ ...ownAttributes(), ...callerAttributes(state) })
            : () => ({ ...ownAttributes(), ...callerAttributes }),
      },
      ...callerOptions,
    },
    [],
  );

  // Not `onCreate`: under StrictMode the first instance is destroyed, so report the one that is mounted.
  useEffect(() => {
    if (editor) callbacks.current.onReady?.(editor);
  }, [editor]);

  useEffect(() => {
    if (editor && editor.isEditable !== editable) editor.setEditable(editable);
  }, [editor, editable]);

  // Hand the new texts to the running editor, then redraw: toolbar, menus, placeholder and attributes.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    editor.storage.i18n.translate = translate;
    editor.view.dispatch(editor.state.tr.setMeta("ceTexts", true));
  }, [editor, translate, placeholder, label]);

  const contextValue = useMemo(() => ({ editor }), [editor]);

  return (
    <EditorContext.Provider value={contextValue}>
      <div className={["ce-editor", className].filter(Boolean).join(" ")}>
        {toolbar && editable && (
          <Toolbar insertMenu={insertMenu} label={toolbarLabel} rows={toolbarRows} />
        )}
        <EditorContent editor={editor} className="ce-content" />
        {bubbleMenu && <BubbleMenus />}
        {children}
      </div>
    </EditorContext.Provider>
  );
}
