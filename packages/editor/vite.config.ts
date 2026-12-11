import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: {
      index: "src/index.ts",
      callout: "src/callout.ts",
      "code-block": "src/code-block.ts",
      details: "src/details.ts",
      emoji: "src/emoji.ts",
      "html-block": "src/html-block.ts",
      image: "src/image.ts",
      table: "src/table.ts",
      video: "src/video.ts",
      font: "src/font.ts",
      "line-height": "src/line-height.ts",
      indent: "src/indent.ts",
      superscript: "src/superscript.ts",
      embed: "src/embed.ts",
      "character-count": "src/character-count.ts",
      // No React, no Tiptap: pages that only display content import this.
      render: "src/render.ts",
    },
    platform: "browser",
    copy: [
      { from: "src/styles.css", to: "dist" },
      { from: "src/prose.css", to: "dist" },
    ],
    dts: {
      generator: "tsgo",
    },
  },
  test: {
    environment: "happy-dom",
    environmentOptions: {
      // Tests parse and output <iframe>s (YouTube, maps): never fetch them over the network.
      happyDOM: {
        settings: { disableIframePageLoading: true, handleDisabledFileLoadingAsSuccess: true },
      },
    },
  },
});
