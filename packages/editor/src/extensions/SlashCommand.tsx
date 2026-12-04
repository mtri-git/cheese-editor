import { Extension } from "@tiptap/core";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";

import { createSuggestionRenderer } from "../components/SuggestionList";
import {
  createTranslator,
  getTranslator,
  resolveText,
  slashGroupLabel,
  type Translate,
} from "../core/i18n";
import { getFeatures } from "../core/registry";
import type { SlashItem } from "../core/types";

const english = createTranslator("en");

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase();

/**
 * Slash items whose title, id or keywords contain the query (accents ignored). Titles are matched in
 * the editor's language (`t`) and in English, so "/table" also finds "Bảng".
 */
export function filterSlashItems(
  items: SlashItem[],
  query: string,
  t: Translate = english,
): SlashItem[] {
  const q = normalize(query.trim());
  if (!q) return items;
  return items.filter((item) =>
    [
      resolveText(item.title, t),
      resolveText(item.title, english),
      item.id,
      ...(item.keywords ?? []),
    ].some((word) => normalize(word).includes(q)),
  );
}

/** A slash item with its texts in the editor's language, as the menu shows it. */
interface ShownSlashItem {
  item: SlashItem;
  title: string;
  description?: string;
  group?: string;
}

/** "/" menu listing the slash items registered by all features. */
export const SlashCommand = Extension.create({
  name: "slashCommand",

  addProseMirrorPlugins() {
    return [
      Suggestion<ShownSlashItem, ShownSlashItem>({
        editor: this.editor,
        char: "/",
        // Allow multi-word queries like "/san pham"; the menu closes once nothing matches.
        allowSpaces: true,
        pluginKey: new PluginKey("ceSlashCommand"),
        allow: ({ editor, state, range }) => {
          const $from = state.doc.resolve(range.from);
          if ($from.parent.type.spec.code) return false;
          const query = state.doc.textBetween(range.from, range.to).slice(1);
          return (
            !query.includes(" ") ||
            filterSlashItems(getFeatures(editor).slash, query, getTranslator(editor)).length > 0
          );
        },
        items: ({ editor, query }) => {
          const t = getTranslator(editor);
          return filterSlashItems(getFeatures(editor).slash, query, t).map((item) => ({
            item,
            title: resolveText(item.title, t),
            description: resolveText(item.description, t),
            group: item.group && slashGroupLabel(item.group, t),
          }));
        },
        command: ({ editor, range, props }) => props.item.command({ editor, range }),
        render: createSuggestionRenderer<ShownSlashItem>({
          getKey: (shown) => shown.item.id,
          getGroup: (shown) => shown.group,
          renderItem: (item) => {
            const Icon = item.item.icon;
            return (
              <>
                <span className="ce-suggestion-icon">{Icon && <Icon size={18} />}</span>
                <span className="ce-suggestion-text">
                  <span className="ce-suggestion-title">{item.title}</span>
                  {item.description && (
                    <span className="ce-suggestion-desc">{item.description}</span>
                  )}
                </span>
              </>
            );
          },
        }),
      }),
    ];
  },
});
