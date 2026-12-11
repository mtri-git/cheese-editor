import { Editor as TiptapEditor, type AnyExtension } from "@tiptap/core";
import { afterEach, describe, expect, test } from "vite-plus/test";

import { basicKit, createNodeFeature, FeatureRegistry, resolveFeatures } from "../src";
import { embed } from "../src/embed";
import { renderToHtml } from "../src/render";
import { video } from "../src/video";

const editors: TiptapEditor[] = [];

function createEditor(content: string, features = [...basicKit(), video(), embed()]) {
  const resolved = resolveFeatures(features);
  const extensions: AnyExtension[] = [
    ...resolved.extensions,
    FeatureRegistry.configure({ resolved }),
  ];
  const editor = new TiptapEditor({ extensions, content });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  editors.splice(0).forEach((editor) => editor.destroy());
});

const types = (editor: TiptapEditor) => editor.getJSON().content?.map((node) => node.type);

// What Quill saves for a YouTube video: a bare iframe between paragraphs.
const QUILL_VIDEO =
  '<p>Intro</p><iframe class="ql-video" frameborder="0" allowfullscreen="true" src="https://www.youtube.com/embed/VPv4LCi3eWo?showinfo=0"></iframe><p><br></p><h2>Next</h2>';

describe("HTML from other editors", () => {
  test("a Quill YouTube iframe becomes a video node instead of being dropped", () => {
    const editor = createEditor(QUILL_VIDEO);
    expect(types(editor)).toEqual(["paragraph", "video", "paragraph", "heading"]);
    expect(editor.getJSON().content?.[1]?.attrs).toEqual({
      src: "https://www.youtube.com/embed/VPv4LCi3eWo?showinfo=0",
    });
  });

  test("an iframe inside a paragraph is lifted out as a video", () => {
    const editor = createEditor(
      '<p>Watch <iframe src="https://player.vimeo.com/video/76979871"></iframe></p>',
    );
    expect(types(editor)).toContain("video");
  });

  test("<video src> becomes a video node", () => {
    const editor = createEditor('<video src="https://cdn.example.com/a.mp4" controls></video>');
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "video",
      attrs: { src: "https://cdn.example.com/a.mp4" },
    });
  });

  test("a <video> with a javascript: src is not read", () => {
    const editor = createEditor('<video src="javascript:alert(1)"></video>');
    expect(types(editor)).not.toContain("video");
  });

  test("an iframe of an allowed embed site becomes an embed, with its height", () => {
    const editor = createEditor(
      '<iframe src="https://www.google.com/maps/embed?pb=abc" height="300"></iframe>',
    );
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "embed",
      attrs: { src: "https://www.google.com/maps/embed?pb=abc", height: 300 },
    });
  });

  test("an iframe of any other site is dropped, as before", () => {
    const editor = createEditor('<p>a</p><iframe src="https://evil.example/x"></iframe>');
    expect(types(editor)).toEqual(["paragraph"]);
  });

  test("without the video feature a YouTube iframe is still dropped (no crash)", () => {
    const editor = createEditor(QUILL_VIDEO, basicKit());
    expect(types(editor)).not.toContain("video");
  });
});

describe("getHTML() of video and embed", () => {
  test("a video saves the same iframe that render outputs, so stored HTML still plays", () => {
    const editor = createEditor(QUILL_VIDEO);
    const html = editor.getHTML();
    expect(html).toContain(
      '<div data-type="video" data-src="https://www.youtube.com/embed/VPv4LCi3eWo?showinfo=0"><iframe src="https://www.youtube.com/embed/VPv4LCi3eWo"',
    );
    const rendered = renderToHtml(editor.getJSON());
    const iframeOf = (value: string) => /<iframe[^>]*src="([^"]+)"/.exec(value)?.[1];
    expect(iframeOf(html)).toBe(iframeOf(rendered));
  });

  test("the saved HTML opens again as the same document", () => {
    const first = createEditor(QUILL_VIDEO);
    const second = createEditor(first.getHTML());
    expect(second.getJSON()).toEqual(first.getJSON());
    expect(second.getHTML()).toBe(first.getHTML());
  });

  test("an empty video saves an empty div", () => {
    const editor = createEditor('<div data-type="video"></div>');
    expect(editor.getHTML()).toBe('<div data-type="video" data-src=""></div>');
  });

  test("an embed saves a sandboxed iframe and reads back with its height", () => {
    const first = createEditor(
      '<div data-type="embed" data-src="https://www.loom.com/embed/abc" data-height="600"></div>',
    );
    const html = first.getHTML();
    expect(html).toContain('sandbox="allow-scripts');
    expect(html).toContain('style="height: 600px;"');
    expect(createEditor(html).getJSON()).toEqual(first.getJSON());
  });
});

describe("createNodeFeature parseHTML", () => {
  test("a node without data-* attributes keeps what its rule read, then the defaults", () => {
    const badge = createNodeFeature({
      name: "badge",
      attrs: { label: "new", tone: "info" },
      component: () => null,
      parseHTML: [{ tag: "section.badge", getAttrs: (el) => ({ label: el.textContent ?? "" }) }],
    });
    const editor = createEditor('<section class="badge">hot</section>', [...basicKit(), badge]);
    expect(editor.getJSON().content?.[0]).toMatchObject({
      type: "badge",
      attrs: { label: "hot", tone: "info" },
    });
  });

  test("data-* attributes still win over the defaults", () => {
    const editor = createEditor(
      '<div data-type="video" data-src="https://youtu.be/VPv4LCi3eWo"></div>',
    );
    expect(editor.getJSON().content?.[0]?.attrs).toEqual({ src: "https://youtu.be/VPv4LCi3eWo" });
  });
});
