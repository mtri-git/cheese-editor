import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vite-plus/test";

import {
  basicKit,
  createTranslator,
  en,
  Editor,
  filterSlashItems,
  resolveFeatures,
  resolveText,
  vi,
  type EditorProps,
  type SlashItem,
} from "../src";
import { callout } from "../src/callout";
import { codeBlock } from "../src/code-block";
import { details } from "../src/details";
import { htmlBlock } from "../src/html-block";
import { image } from "../src/image";
import { table } from "../src/table";
import { video } from "../src/video";

afterEach(cleanup);

const features = [...basicKit(), table()];

async function mount(props: Partial<EditorProps> = {}) {
  const view = render(<Editor features={features} content="<p>hi</p>" {...props} />);
  const area = await waitFor(() => {
    const element = view.container.querySelector<HTMLElement>(".ProseMirror");
    expect(element).not.toBeNull();
    return element as HTMLElement;
  });
  return { view, area };
}

describe("messages", () => {
  test("Vietnamese has every English key, none empty", () => {
    expect(Object.keys(vi).sort()).toEqual(Object.keys(en).sort());
    for (const value of Object.values(vi)) expect(value.trim()).not.toBe("");
  });

  test("fills in variables, falls back to English, then to the key", () => {
    const t = createTranslator("vi", { custom: "Của tôi" });
    expect(t("heading", { level: 2 })).toBe("Tiêu đề 2");
    expect(t("custom")).toBe("Của tôi");
    expect(t("missing.key")).toBe("missing.key");
    expect(createTranslator("vi", { bold: "Đậm" })("bold")).toBe("Đậm");
  });
});

describe("editor", () => {
  test("is English by default", async () => {
    const { area } = await mount();
    expect(area.getAttribute("aria-label")).toBe("Rich text editor");
    expect(screen.getByRole("button", { name: "Bold" })).toBeTruthy();
    expect(screen.getByRole("toolbar").getAttribute("aria-label")).toBe("Formatting");
  });

  test("shows Vietnamese texts with locale vi", async () => {
    const { area } = await mount({ locale: "vi" });
    expect(area.getAttribute("aria-label")).toBe("Trình soạn thảo văn bản");
    expect(screen.getByRole("button", { name: "In đậm" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Chèn" })).toBeTruthy();
    expect(screen.getByRole("toolbar").getAttribute("aria-label")).toBe("Định dạng");
  });

  test("switches language while mounted", async () => {
    const { view, area } = await mount();
    view.rerender(<Editor features={features} content="<p>hi</p>" locale="vi" />);
    await waitFor(() => expect(screen.getByRole("button", { name: "In đậm" })).toBeTruthy());
    expect(area.getAttribute("aria-label")).toBe("Trình soạn thảo văn bản");
  });

  test("lets messages override a text", async () => {
    await mount({ locale: "vi", messages: { bold: "Đậm" } });
    expect(screen.getByRole("button", { name: "Đậm" })).toBeTruthy();
  });

  test("keeps an explicit label", async () => {
    const { area } = await mount({ locale: "vi", label: "Nội dung" });
    expect(area.getAttribute("aria-label")).toBe("Nội dung");
  });
});

describe("built-in features", () => {
  const all = resolveFeatures([
    ...basicKit(),
    table(),
    image(),
    callout(),
    codeBlock(),
    details(),
    video(),
    htmlBlock(),
  ]);

  test("slash items have texts in each language, never a bare key", () => {
    for (const locale of ["en", "vi"] as const) {
      const t = createTranslator(locale);
      for (const item of all.slash) {
        for (const text of [item.title, item.description]) {
          const shown = resolveText(text, t);
          if (shown === undefined) continue;
          expect(shown in en, `${item.id}: "${shown}"`).toBe(false);
        }
      }
    }
  });
});

describe("slash search", () => {
  const items: SlashItem[] = [
    { id: "table", title: (t) => t("table"), command: () => {} },
    { id: "plain", title: "Sản phẩm", command: () => {} },
  ];
  const t = createTranslator("vi");

  test("matches the translated title and the English one", () => {
    expect(filterSlashItems(items, "bang", t).map((item) => item.id)).toEqual(["table"]);
    expect(filterSlashItems(items, "table", t).map((item) => item.id)).toEqual(["table"]);
  });

  test("still takes plain string titles", () => {
    expect(filterSlashItems(items, "san pham", t).map((item) => item.id)).toEqual(["plain"]);
  });
});
