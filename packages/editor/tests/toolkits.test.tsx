import { Editor as TiptapEditor, type AnyExtension } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vite-plus/test";

import { basicKit, Editor, FeatureRegistry, resolveFeatures, type EditorFeature } from "../src";
import { CharacterCount, characterCount } from "../src/character-count";
import { embed, toIframeUrl } from "../src/embed";
import { fontFamily, fontSize } from "../src/font";
import { indent } from "../src/indent";
import { lineHeight } from "../src/line-height";
import { renderToHtml } from "../src/render";
import { subscript, superscript } from "../src/superscript";

const editors: TiptapEditor[] = [];

function createEditor(features: EditorFeature[], content = "<p>hello</p>") {
  const resolved = resolveFeatures([...basicKit(), ...features]);
  const extensions: AnyExtension[] = [
    ...resolved.extensions,
    FeatureRegistry.configure({ resolved }),
    Markdown,
  ];
  const editor = new TiptapEditor({ extensions, content });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
  cleanup();
});

const MAP = "https://www.google.com/maps/embed?pb=!1m18!1m12";

describe("toIframeUrl", () => {
  test("takes a provider's embed link or its <iframe> code", () => {
    expect(toIframeUrl(MAP)).toBe(MAP);
    expect(toIframeUrl(`<iframe src="${MAP}&amp;z=3" width="600"></iframe>`)).toBe(`${MAP}&z=3`);
    expect(
      toIframeUrl("https://www.openstreetmap.org/export/embed.html?bbox=105.8,21.0&layer=mapnik"),
    ).not.toBeNull();
  });

  test("refuses other sites, other paths, http and credentials", () => {
    expect(toIframeUrl("https://evil.example/maps/embed")).toBeNull();
    expect(toIframeUrl("https://www.google.com/search?q=x")).toBeNull();
    expect(toIframeUrl("http://www.google.com/maps/embed?pb=1")).toBeNull();
    expect(toIframeUrl("https://user:pw@www.google.com/maps/embed")).toBeNull();
    expect(toIframeUrl("javascript:alert(1)")).toBeNull();
  });

  test("allows extra hosts", () => {
    expect(toIframeUrl("https://embed.example.com/x", ["embed.example.com"])).toBe(
      "https://embed.example.com/x",
    );
  });
});

describe("editor features", () => {
  test("font size and font family set textStyle, sharing one TextStyle", () => {
    const editor = createEditor([fontSize(), fontFamily()]);
    const names = editor.extensionManager.extensions.map((e) => e.name);
    expect(names.filter((name) => name === "textStyle")).toHaveLength(1);
    editor.chain().selectAll().setFontSize("18px").setFontFamily("Georgia, serif").run();
    expect(editor.getHTML()).toContain("font-size: 18px");
    expect(editor.getHTML()).toContain("font-family: Georgia, serif");
  });

  test("line height applies to the block", () => {
    const editor = createEditor([lineHeight()]);
    editor.chain().selectAll().setLineHeight("1.5").run();
    expect(editor.getHTML()).toBe('<p style="line-height: 1.5;">hello</p>');
    editor.chain().selectAll().unsetLineHeight().run();
    expect(editor.getHTML()).toBe("<p>hello</p>");
  });

  test("indent shifts paragraphs, and nests list items", () => {
    const editor = createEditor([indent({ max: 2 })]);
    editor.commands.indent();
    editor.commands.indent();
    editor.commands.indent();
    expect(editor.getHTML()).toBe('<p data-indent="2" style="margin-left: 4em;">hello</p>');
    editor.commands.outdent();
    expect(editor.getHTML()).toContain('data-indent="1"');
    expect(editor.can().outdent()).toBe(true);
    // can() only checks.
    expect(editor.getHTML()).toContain('data-indent="1"');

    const list = createEditor([indent()], "<ul><li><p>a</p></li><li><p>b</p></li></ul>");
    list.commands.setTextSelection(list.state.doc.content.size - 3);
    list.commands.indent();
    expect(list.getHTML()).toContain("<ul><li><p>a</p><ul><li><p>b</p></li></ul></li></ul>");
  });

  test("indent survives an HTML round trip", () => {
    const editor = createEditor([indent()], '<p data-indent="3">x</p>');
    expect(editor.getJSON().content?.[0].attrs?.indent).toBe(3);
  });

  test("superscript and subscript exclude each other and survive markdown", () => {
    const editor = createEditor([superscript(), subscript()], "<p>x2</p>");
    editor.chain().setTextSelection({ from: 2, to: 3 }).toggleMark("superscript").run();
    expect(editor.getHTML()).toBe("<p>x<sup>2</sup></p>");
    editor.chain().setTextSelection({ from: 2, to: 3 }).toggleMark("subscript").run();
    expect(editor.getHTML()).toBe("<p>x<sub>2</sub></p>");
    const md = editor.getMarkdown();
    expect(md).toContain("<sub>2</sub>");
    const again = createEditor([superscript(), subscript()]);
    again.commands.setContent(md, { contentType: "markdown" });
    expect(again.getHTML()).toBe("<p>x<sub>2</sub></p>");
  });

  test("embed saves its address and height", () => {
    const feature = embed();
    const editor = createEditor([feature], "");
    feature.insert(editor, { src: MAP });
    expect(editor.getHTML()).toContain('data-type="embed"');
    expect(editor.getHTML()).toContain('data-height="450"');
    expect(feature.slash?.map((item) => item.id)).toEqual(["embed", "embedMap"]);
  });
});

describe("render", () => {
  test("renders font styles, and drops unsafe values", () => {
    const text = (attrs: Record<string, unknown>) => ({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "a", marks: [{ type: "textStyle", attrs }] }],
        },
      ],
    });
    expect(renderToHtml(text({ fontSize: "18px", fontFamily: '"Times New Roman", serif' }))).toBe(
      '<p><span style="font-size: 18px; font-family: &quot;Times New Roman&quot;, serif;">a</span></p>',
    );
    expect(renderToHtml(text({ fontSize: "18px;color:red", fontFamily: "x;}body{" }))).toBe(
      "<p>a</p>",
    );
  });

  test("renders line height, indent, sup and sub", () => {
    const html = renderToHtml({
      type: "doc",
      content: [
        {
          type: "paragraph",
          attrs: { textAlign: "center", lineHeight: "1.5", indent: 2 },
          content: [
            { type: "text", text: "x" },
            { type: "text", text: "2", marks: [{ type: "superscript" }] },
            { type: "text", text: "i", marks: [{ type: "subscript" }] },
          ],
        },
      ],
    });
    expect(html).toBe(
      '<p data-indent="2" style="text-align: center; line-height: 1.5; margin-left: 4em;">x<sup>2</sup><sub>i</sub></p>',
    );
  });

  test("renders an embed in a sandboxed iframe, and nothing for an unknown site", () => {
    const doc = (src: string) => ({
      type: "doc",
      content: [{ type: "embed", attrs: { src, height: 300 } }],
    });
    const html = renderToHtml(doc(MAP));
    expect(html).toContain(`<iframe src="${MAP}"`);
    expect(html).toContain('sandbox="allow-scripts');
    expect(html).toContain('height="300"');
    expect(renderToHtml(doc("https://evil.example/x"))).toBe("");
    expect(renderToHtml(doc("https://evil.example/x"), { embedHosts: ["evil.example"] })).toContain(
      "<iframe",
    );
  });
});

describe("CharacterCount", () => {
  test("shows words and characters in the editor's language", async () => {
    const view = render(
      <Editor
        features={[...basicKit(), characterCount({ limit: 100 })]}
        content="<p>xin chào</p>"
        locale="vi"
      >
        <CharacterCount />
      </Editor>,
    );
    await waitFor(() => {
      expect(view.container.querySelector(".ce-status")?.textContent).toBe("2 từ8/100 ký tự");
    });
  });
});
