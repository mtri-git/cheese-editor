import { Details, DetailsContent, DetailsSummary } from "@tiptap/extension-details";
import { ChevronsDownUp } from "lucide-react";

import { ToolbarButton } from "../components/ToolbarButton";
import { getTranslator } from "../core/i18n";
import { defineFeature } from "../core/registry";

/** Collapsible block (`<details>` / `<summary>`). */
export function details() {
  return defineFeature({
    name: "details",
    extensions: [
      Details.configure({ persist: true, HTMLAttributes: { class: "ce-details" } }),
      DetailsSummary,
      DetailsContent,
    ],
    toolbar: [
      {
        id: "details",
        group: "insert",
        render: ({ editor }) => (
          <ToolbarButton
            icon={ChevronsDownUp}
            title={getTranslator(editor)("details")}
            active={editor.isActive("details")}
            disabled={!editor.isEditable}
            onClick={() =>
              editor.isActive("details")
                ? editor.chain().focus().unsetDetails().run()
                : editor.chain().focus().setDetails().run()
            }
          />
        ),
      },
    ],
    slash: [
      {
        id: "details",
        title: (t) => t("details"),
        description: (t) => t("detailsDescription"),
        icon: ChevronsDownUp,
        group: "Insert",
        keywords: ["details", "collapse", "accordion", "thu gon"],
        command: ({ editor, range }) =>
          editor.chain().focus().deleteRange(range).setDetails().run(),
      },
    ],
  });
}
