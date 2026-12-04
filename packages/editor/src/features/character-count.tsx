import { CharacterCount as CharacterCountExtension } from "@tiptap/extensions";
import { useCurrentEditor, useEditorState } from "@tiptap/react";

import { getTranslator } from "../core/i18n";
import { defineFeature } from "../core/registry";

export interface CharacterCountOptions {
  /** Most characters allowed. Typing past it is blocked. Default: no limit. */
  limit?: number | null;
  /** Count characters as text (`textSize`, default) or as document positions (`nodeSize`). */
  mode?: "textSize" | "nodeSize";
}

/**
 * Counts words and characters, and can cap the length. Show the numbers with `<CharacterCount />`
 * inside `<Editor>`, or read `editor.storage.characterCount.words()` / `.characters()`.
 */
export function characterCount(options: CharacterCountOptions = {}) {
  return defineFeature({
    name: "characterCount",
    extensions: [
      CharacterCountExtension.configure({
        limit: options.limit ?? null,
        mode: options.mode ?? "textSize",
      }),
    ],
  });
}

export interface CharacterCountProps {
  className?: string;
  /** Show the word count. Default true. */
  words?: boolean;
}

/** Status line with the word and character counts. Render it as a child of `<Editor>`. */
export function CharacterCount({ className, words = true }: CharacterCountProps) {
  const { editor } = useCurrentEditor();
  const counts = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const storage = current?.storage.characterCount;
      return storage
        ? {
            words: storage.words(),
            characters: storage.characters(),
            limit: current.extensionManager.extensions.find((e) => e.name === "characterCount")
              ?.options.limit as number | null | undefined,
          }
        : null;
    },
  });
  if (!editor || !counts) return null;
  const t = getTranslator(editor);
  const over = counts.limit ? counts.characters >= counts.limit : false;
  return (
    <div
      className={["ce-status", over && "is-full", className].filter(Boolean).join(" ")}
      aria-live="polite"
    >
      {words && <span>{t("words", { count: counts.words })}</span>}
      <span>
        {counts.limit
          ? t("charactersLimit", { count: counts.characters, limit: counts.limit })
          : t("characters", { count: counts.characters })}
      </span>
    </div>
  );
}
