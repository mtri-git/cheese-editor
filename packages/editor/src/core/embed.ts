/**
 * Video embed URLs. No React and no DOM: the editor and `cheese-editor/render` share it, so what the
 * editor shows and what a page renders come from the same allowlist.
 */

/**
 * Turn a YouTube or Vimeo page URL into its embeddable URL. Returns null for anything else (such as a
 * direct video file). The result is built from the captured video id only, never from the input URL.
 */
export function toEmbedUrl(url: string): string | null {
  const youtube = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/,
  );
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

/** A site whose pages may be put in an iframe, and which of its URLs are embeds. */
export interface EmbedProvider {
  name: string;
  /** Host names, compared exactly (`www.google.com`). */
  hosts: string[];
  /** The path (with search) an embed URL starts with, e.g. `/maps/embed`. Default: any. */
  paths?: RegExp;
}

/** Sites that publish embeddable pages. Only `https` URLs on these hosts and paths are embedded. */
export const EMBED_PROVIDERS: EmbedProvider[] = [
  { name: "Google Maps", hosts: ["www.google.com", "maps.google.com"], paths: /^\/maps\/embed/ },
  { name: "OpenStreetMap", hosts: ["www.openstreetmap.org"], paths: /^\/export\/embed\.html/ },
  {
    name: "Figma",
    hosts: ["www.figma.com", "embed.figma.com"],
    paths: /^\/(embed|design|file|proto|board)/,
  },
  { name: "CodePen", hosts: ["codepen.io"], paths: /^\/[\w-]+\/embed\// },
  { name: "CodeSandbox", hosts: ["codesandbox.io"], paths: /^\/(embed|p\/sandbox)\// },
  { name: "Spotify", hosts: ["open.spotify.com"], paths: /^\/embed\// },
  { name: "SoundCloud", hosts: ["w.soundcloud.com"], paths: /^\/player\// },
  { name: "Loom", hosts: ["www.loom.com"], paths: /^\/embed\// },
];

/** The `src` of the first `<iframe>` in a pasted snippet, or the input itself. */
function srcOf(input: string): string {
  const match = /<iframe\b[^>]*\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(input);
  const src = match ? (match[1] ?? match[2] ?? match[3] ?? "") : input;
  return src.trim().replace(/&amp;/g, "&");
}

/**
 * The URL to put in an iframe for a pasted link or `<iframe>` snippet, or `null` when it is not an
 * `https` URL of a known provider (see `EMBED_PROVIDERS`) or of one of `extraHosts`. Shared by the
 * editor and `cheese-editor/render`, so both accept the same addresses.
 */
export function toIframeUrl(input: string, extraHosts: readonly string[] = []): string | null {
  let url: URL;
  try {
    url = new URL(srcOf(input));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (extraHosts.some((extra) => extra.toLowerCase() === host)) return url.href;
  const provider = EMBED_PROVIDERS.find((item) => item.hosts.includes(host));
  if (!provider) return null;
  if (provider.paths && !provider.paths.test(url.pathname + url.search)) return null;
  return url.href;
}

/** What an embed iframe may do: run its own scripts on its own origin, open links, go full screen. */
export const IFRAME_SANDBOX =
  "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-presentation";
