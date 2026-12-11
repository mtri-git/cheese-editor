import { AppWindow, ExternalLink, MapPinned, Trash } from "lucide-react";
import { useState } from "react";

import { UrlForm } from "../components/Popover";
import { ToolbarButton, ToolbarSeparator } from "../components/ToolbarButton";
import { createNodeFeature } from "../core/createNodeFeature";
import { IFRAME_SANDBOX, toIframeUrl } from "../core/embed";
import { getTranslator } from "../core/i18n";

export { EMBED_PROVIDERS, toIframeUrl, type EmbedProvider } from "../core/embed";

export interface EmbedFeatureOptions {
  /**
   * More hosts whose pages may be embedded, any path, `https` only (`["embed.example.com"]`). Pass
   * the same list to `cheese-editor/render` as `embedHosts`, or a page will not show those embeds.
   */
  hosts?: string[];
  /** Height of a new embed in pixels. Default 450. */
  height?: number;
}

const HEIGHTS = [
  { label: "S", value: 300 },
  { label: "M", value: 450 },
  { label: "L", value: 600 },
];

/**
 * An iframe of a page made to be embedded: Google Maps and OpenStreetMap, Figma, CodePen,
 * CodeSandbox, Spotify, SoundCloud, Loom (see `EMBED_PROVIDERS`). Paste the share link or the
 * `<iframe>` code the site gives. Any other address is refused, in the editor and in `render`.
 * Saved as `<div data-type="embed" data-src="..." data-height="450">` holding the same sandboxed
 * `<iframe>` that `cheese-editor/render` outputs. A bare `<iframe>` of an allowed site (HTML from
 * another editor) is read as an embed too; any other iframe is dropped.
 */
export function embed(options: EmbedFeatureOptions = {}) {
  const hosts = options.hosts ?? [];
  const height = options.height ?? 450;

  const feature = createNodeFeature({
    name: "embed",
    attrs: { src: "", height },
    parseHTML: [
      {
        tag: "iframe[src]",
        getAttrs: (element) => {
          const url = toIframeUrl(element.getAttribute("src") ?? "", hosts);
          if (!url) return false;
          const found = Number.parseInt(element.getAttribute("height") ?? "", 10);
          return { src: url, height: found >= 120 && found <= 1200 ? found : height };
        },
      },
    ],
    renderHTML: ({ src, height: saved }) => {
      const url = src ? toIframeUrl(src, hosts) : null;
      if (!url) return null;
      const size = Math.min(Math.max(Number(saved) || height, 120), 1200);
      return [
        "iframe",
        {
          src: url,
          title: "Embed",
          sandbox: IFRAME_SANDBOX,
          loading: "lazy",
          allow: "fullscreen; clipboard-write; encrypted-media; picture-in-picture",
          referrerpolicy: "strict-origin-when-cross-origin",
          height: String(size),
          style: `height: ${size}px;`,
        },
      ];
    },
    component: ({ attrs, updateAttrs, editable, selected, editor }) => {
      const t = getTranslator(editor);
      const [refused, setRefused] = useState(false);
      if (!attrs.src) {
        return editable ? (
          <div className="ce-embed-empty" contentEditable={false}>
            <AppWindow size={18} />
            <UrlForm
              placeholder={t("embedPlaceholder")}
              submitLabel={t("videoEmbed")}
              onSubmit={(value) => {
                const url = value && toIframeUrl(value, hosts);
                if (url) updateAttrs({ src: url });
                else setRefused(Boolean(value));
              }}
            />
            {refused && (
              <span className="ce-embed-error" role="alert">
                {t("embedUnsupported")}
              </span>
            )}
          </div>
        ) : null;
      }
      const url = toIframeUrl(attrs.src, hosts);
      return (
        <div
          className={["ce-embed", selected && "is-selected"].filter(Boolean).join(" ")}
          contentEditable={false}
          style={{ height: Math.min(Math.max(Number(attrs.height) || height, 120), 1200) }}
        >
          {url ? (
            <iframe
              src={url}
              title={t("embed")}
              sandbox={IFRAME_SANDBOX}
              loading="lazy"
              allow="fullscreen; clipboard-write; encrypted-media; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          ) : (
            <span className="ce-embed-error">{t("embedUnsupported")}</span>
          )}
        </div>
      );
    },
    toolbar: { icon: AppWindow, title: (t) => t("embed") },
    slash: {
      title: (t) => t("embed"),
      description: (t) => t("embedDescription"),
      icon: AppWindow,
      keywords: ["iframe", "figma", "codepen", "spotify", "nhung"],
    },
    bubble: ({ editor, attrs, updateAttrs, deleteNode }) => {
      const t = getTranslator(editor);
      return (
        <>
          {HEIGHTS.map((size) => (
            <ToolbarButton
              key={size.value}
              title={`${t("embedHeight")}: ${size.value}px`}
              active={Number(attrs.height) === size.value}
              className="ce-btn-text"
              onClick={() => updateAttrs({ height: size.value })}
            >
              {size.label}
            </ToolbarButton>
          ))}
          <ToolbarSeparator />
          {attrs.src && (
            <ToolbarButton
              icon={ExternalLink}
              title={t("embedOpen")}
              onClick={() => window.open(attrs.src, "_blank", "noopener,noreferrer")}
            />
          )}
          <ToolbarButton icon={Trash} title={t("embedDelete")} onClick={deleteNode} />
        </>
      );
    },
  });

  // A second entry for maps, the most common embed: same node, easier to find.
  feature.slash?.push({
    id: "embedMap",
    title: (t) => t("map"),
    description: (t) => t("mapDescription"),
    icon: MapPinned,
    group: "insert",
    keywords: ["map", "google maps", "openstreetmap", "ban do", "dia chi"],
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      feature.insert(editor);
    },
  });

  return feature;
}
