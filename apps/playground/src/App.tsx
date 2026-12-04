import { useState } from "react";
import { basicKit, Editor, importMarkdown, type TiptapEditor } from "cheese-editor";
import { callout } from "cheese-editor/callout";
import { CharacterCount, characterCount } from "cheese-editor/character-count";
import { codeBlock } from "cheese-editor/code-block";
import { details } from "cheese-editor/details";
import { embed } from "cheese-editor/embed";
import { emoji } from "cheese-editor/emoji";
import { fontFamily, fontSize } from "cheese-editor/font";
import { htmlBlock } from "cheese-editor/html-block";
import { image } from "cheese-editor/image";
import { indent } from "cheese-editor/indent";
import { lineHeight } from "cheese-editor/line-height";
import { dataNode, renderContent } from "cheese-editor/render";
import { subscript, superscript } from "cheese-editor/superscript";
import { table } from "cheese-editor/table";
import { video } from "cheese-editor/video";

import { productCard } from "./ProductCard";

// What a page that only shows the content does: no React editor, no Tiptap, just this.
// A node made with createNodeFeature is rendered as <div data-type="product-card" data-product-id="...">.
// rawHtml: the playground shows your own HTML blocks. A site does this only for content it trusts.
const renderOptions = { nodes: { productCard: dataNode() }, rawHtml: true };

// Module scope: features are read once when the editor mounts.
const features = [
  ...basicKit(),
  fontFamily(),
  fontSize(),
  superscript(),
  subscript(),
  lineHeight(),
  indent(),
  image(),
  table(),
  codeBlock(),
  callout(),
  details(),
  video(),
  htmlBlock(),
  embed(),
  emoji(),
  characterCount(),
  productCard,
];

const INITIAL = `# Cheese Editor

Editor nhẹ dựa trên **Tiptap v3**. Gõ \`/\` để mở menu lệnh, bôi đen chữ để hiện bubble menu.

- Import file \`.md\` bằng nút trên toolbar, hoặc **paste markdown** trực tiếp
- Thêm component custom chỉ với \`createNodeFeature()\`

> [!TIP]
> Kéo icon ⠿ bên trái mỗi block để di chuyển.

\`\`\`ts
const features = [...basicKit(), image(), table(), productCard];
\`\`\`

| Tính năng | Subpath |
| --- | --- |
| Table | \`cheese-editor/table\` |
| Image | \`cheese-editor/image\` |

<div data-type="product-card" data-product-id="sp-002" data-layout="horizontal"></div>

Bản đồ nhúng bằng \`cheese-editor/embed\` (gõ \`/map\`):

<div data-type="embed" data-src="https://www.openstreetmap.org/export/embed.html?bbox=105.835%2C21.020%2C105.862%2C21.037&amp;layer=mapnik" data-height="300"></div>
`;

type OutputTab = "preview" | "markdown" | "html" | "json";

export function App() {
  const [editor, setEditor] = useState<TiptapEditor | null>(null);
  const [tab, setTab] = useState<OutputTab>("preview");
  const [, setVersion] = useState(0);
  const [dark, setDark] = useState(false);
  const [editable, setEditable] = useState(true);
  const [locale, setLocale] = useState<"en" | "vi">("vi");
  const [mdInput, setMdInput] = useState("");

  const output = !editor
    ? ""
    : tab === "markdown"
      ? editor.getMarkdown()
      : tab === "html"
        ? editor.getHTML()
        : tab === "json"
          ? JSON.stringify(editor.getJSON(), null, 2)
          : "";

  // renderContent escapes text, limits URLs to safe schemes and skips unknown nodes, so its output is
  // safe to insert as HTML. See "Hiển thị nội dung ở frontend" in the README.
  const previewHtml =
    editor && tab === "preview" ? renderContent(editor.getJSON(), renderOptions) : "";

  return (
    <div className={`app ${dark ? "dark" : ""}`}>
      <header className="app-header">
        <h1>Cheese Editor</h1>
        <div className="app-actions">
          <label>
            <input
              type="checkbox"
              checked={editable}
              onChange={(e) => setEditable(e.target.checked)}
            />{" "}
            Editable
          </label>
          <button type="button" onClick={() => setLocale((l) => (l === "vi" ? "en" : "vi"))}>
            {locale === "vi" ? "English" : "Tiếng Việt"}
          </button>
          <button type="button" onClick={() => setDark((d) => !d)}>
            {dark ? "Light" : "Dark"}
          </button>
        </div>
      </header>

      <main className="app-main">
        <Editor
          features={features}
          content={INITIAL}
          contentType="markdown"
          editable={editable}
          locale={locale}
          onReady={setEditor}
          onChange={() => setVersion((v) => v + 1)}
        >
          <CharacterCount />
        </Editor>

        <aside className="app-side">
          <section>
            <h2>Import markdown text</h2>
            <textarea
              value={mdInput}
              onChange={(e) => setMdInput(e.target.value)}
              placeholder="# Paste markdown here"
              rows={6}
            />
            <div className="app-row">
              <button
                type="button"
                disabled={!editor || !mdInput}
                onClick={() => editor && importMarkdown(editor, mdInput, "replace")}
              >
                Replace
              </button>
              <button
                type="button"
                disabled={!editor || !mdInput}
                onClick={() => editor && importMarkdown(editor, mdInput, "insert")}
              >
                Insert at cursor
              </button>
            </div>
          </section>

          <section>
            <div className="app-tabs">
              {(["preview", "markdown", "html", "json"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={tab === t ? "is-active" : ""}
                  onClick={() => setTab(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            {tab === "preview" ? (
              <div
                className="app-preview ce-prose"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            ) : (
              <pre className="app-output">{output}</pre>
            )}
          </section>
        </aside>
      </main>
    </div>
  );
}
