import { Trash, Video } from "lucide-react";

import { UrlForm } from "../components/Popover";
import { ToolbarButton } from "../components/ToolbarButton";
import { createNodeFeature } from "../core/createNodeFeature";
import { toEmbedUrl } from "../core/embed";
import { getTranslator } from "../core/i18n";

export { toEmbedUrl };

/** A direct video file: `http(s)` or a relative URL, never `javascript:` and the like. */
const isVideoFileUrl = (src: string) => /^(https?:\/\/|\/(?!\/)|\.{0,2}\/)/i.test(src);

/**
 * Video embed (YouTube, Vimeo or a direct .mp4/.webm URL). Inserted empty, then asks for the URL inline.
 *
 * Saved as `<div data-type="video" data-src="...">` holding the same `<iframe>` (or `<video>`) that
 * `cheese-editor/render` outputs, so stored HTML plays on a page that renders it as is. HTML from
 * other editors is read too: a YouTube/Vimeo `<iframe>` (Quill's `iframe.ql-video`, Tiptap's,
 * a pasted embed code) and `<video src>`.
 */
export const video = () =>
  createNodeFeature({
    name: "video",
    attrs: { src: "" },
    parseHTML: [
      {
        tag: "iframe[src]",
        getAttrs: (element) => {
          const src = element.getAttribute("src") ?? "";
          return toEmbedUrl(src) ? { src } : false;
        },
      },
      {
        tag: "video[src]",
        getAttrs: (element) => {
          const src = element.getAttribute("src") ?? "";
          return isVideoFileUrl(src) ? { src } : false;
        },
      },
    ],
    renderHTML: ({ src }) => {
      if (!src) return null;
      const embed = toEmbedUrl(src);
      if (embed) {
        return [
          "iframe",
          {
            src: embed,
            title: "Video",
            loading: "lazy",
            allowfullscreen: "",
            allow: "encrypted-media; picture-in-picture",
            referrerpolicy: "strict-origin-when-cross-origin",
          },
        ];
      }
      return isVideoFileUrl(src) ? ["video", { src, controls: "", preload: "metadata" }] : null;
    },
    component: ({ attrs, updateAttrs, editable, selected, editor }) => {
      const t = getTranslator(editor);
      if (!attrs.src) {
        return editable ? (
          <div className="ce-embed-empty" contentEditable={false}>
            <Video size={18} />
            <UrlForm
              placeholder={t("videoPlaceholder")}
              submitLabel={t("videoEmbed")}
              onSubmit={(src) => src && updateAttrs({ src })}
            />
          </div>
        ) : null;
      }
      const embed = toEmbedUrl(attrs.src);
      return (
        <div
          className={["ce-video", selected && "is-selected"].filter(Boolean).join(" ")}
          contentEditable={false}
        >
          {embed ? (
            <iframe
              src={embed}
              title={t("video")}
              allowFullScreen
              allow="autoplay; encrypted-media; picture-in-picture"
            />
          ) : (
            <video src={attrs.src} controls />
          )}
        </div>
      );
    },
    toolbar: { icon: Video, title: (t) => t("video") },
    slash: {
      title: (t) => t("video"),
      description: (t) => t("videoDescription"),
      icon: Video,
      keywords: ["youtube", "vimeo", "embed"],
    },
    bubble: ({ editor, deleteNode }) => (
      <ToolbarButton
        icon={Trash}
        title={getTranslator(editor)("videoDelete")}
        onClick={deleteNode}
      />
    ),
  });
