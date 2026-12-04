import { Extension, type Editor } from "@tiptap/core";

/** English messages. Every other language is checked against these keys. */
export const en = {
  editorLabel: "Rich text editor",
  placeholder: "Type '/' for commands…",
  toolbarLabel: "Formatting",
  more: "More",
  noResults: "No results",
  insert: "Insert",
  dragHandle: "Drag to move, click to select",
  save: "Save",
  apply: "Apply",

  "slashGroup.Basic": "Basic",
  "slashGroup.Insert": "Insert",
  "slashGroup.insert": "Insert",
  "slashGroup.Media": "Media",

  undo: "Undo",
  redo: "Redo",
  textStyle: "Text style",
  paragraph: "Paragraph",
  heading: "Heading {level}",
  text: "Text",
  textDescription: "Plain paragraph",

  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strike: "Strikethrough",
  code: "Inline code",
  link: "Link",
  linkNewTab: "Open in new tab",
  clearFormatting: "Clear formatting",

  textColor: "Text color",
  highlight: "Highlight",
  colorPicker: "More colors",
  colorReset: "Reset",

  alignment: "Alignment",
  alignLeft: "Align left",
  alignCenter: "Align center",
  alignRight: "Align right",
  alignJustify: "Justify",

  bulletList: "Bullet list",
  orderedList: "Numbered list",
  taskList: "Task list",
  quote: "Quote",
  divider: "Divider",

  markdownMenu: "Markdown",
  importMarkdown: "Import Markdown (.md)",
  exportMarkdown: "Export Markdown (.md)",

  codeBlock: "Code block",
  codeBlockDescription: "Syntax highlighted code",
  codeLanguageAuto: "auto",

  details: "Toggle block",
  detailsDescription: "Collapsible section",

  emoji: "Emoji",
  emojiSearch: "Search emoji",

  image: "Image",
  imageDescription: "Upload an image",
  imageAlt: "Alt text",
  imageAltPlaceholder: "Describe the image",
  imageDelete: "Delete image",
  imageTooLarge: 'Image "{name}" exceeds {size} MB',

  table: "Table",
  tableDescription: "{rows}×{cols} table",
  tableRowAbove: "Insert row above",
  tableRowBelow: "Insert row below",
  tableRowDelete: "Delete row",
  tableColumnLeft: "Insert column left",
  tableColumnRight: "Insert column right",
  tableColumnDelete: "Delete column",
  tableMergeCells: "Merge cells",
  tableSplitCell: "Split cell",
  tableHeaderRow: "Toggle header row",
  tableDelete: "Delete table",

  callout: "Callout",
  calloutDescription: "Highlighted note",
  "callout.info": "Info",
  "callout.tip": "Tip",
  "callout.success": "Success",
  "callout.warning": "Warning",
  "callout.danger": "Danger",
  calloutDelete: "Delete callout",

  video: "Video",
  videoDescription: "YouTube, Vimeo or mp4",
  videoPlaceholder: "Paste a YouTube, Vimeo or .mp4 URL",
  videoEmbed: "Embed",
  videoDelete: "Delete video",

  html: "HTML",
  htmlDescription: "Raw HTML block",
  htmlPreview: "HTML preview",
  htmlDelete: "Delete HTML block",

  fontSize: "Font size",
  fontFamily: "Font",
  fontDefault: "Default",
  lineHeight: "Line spacing",
  indent: "Increase indent",
  outdent: "Decrease indent",
  superscript: "Superscript",
  subscript: "Subscript",

  embed: "Embed",
  embedDescription: "Map, Figma, CodePen, Spotify…",
  map: "Map",
  mapDescription: "Google Maps or OpenStreetMap",
  embedPlaceholder: "Paste a link or <iframe> code",
  embedUnsupported: "This address can't be embedded",
  embedHeight: "Height",
  embedDelete: "Delete embed",
  embedOpen: "Open original",

  words: "{count} words",
  characters: "{count} characters",
  charactersLimit: "{count}/{limit} characters",
};

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;

export const vi: Messages = {
  editorLabel: "Trình soạn thảo văn bản",
  placeholder: "Gõ '/' để mở menu lệnh…",
  toolbarLabel: "Định dạng",
  more: "Thêm",
  noResults: "Không có kết quả",
  insert: "Chèn",
  dragHandle: "Kéo để di chuyển, bấm để chọn",
  save: "Lưu",
  apply: "Áp dụng",

  "slashGroup.Basic": "Cơ bản",
  "slashGroup.Insert": "Chèn",
  "slashGroup.insert": "Chèn",
  "slashGroup.Media": "Đa phương tiện",

  undo: "Hoàn tác",
  redo: "Làm lại",
  textStyle: "Kiểu chữ",
  paragraph: "Đoạn văn",
  heading: "Tiêu đề {level}",
  text: "Văn bản",
  textDescription: "Đoạn văn thường",

  bold: "In đậm",
  italic: "In nghiêng",
  underline: "Gạch chân",
  strike: "Gạch ngang",
  code: "Mã nội dòng",
  link: "Liên kết",
  linkNewTab: "Mở trong tab mới",
  clearFormatting: "Xoá định dạng",

  textColor: "Màu chữ",
  highlight: "Tô nền",
  colorPicker: "Chọn màu khác",
  colorReset: "Mặc định",

  alignment: "Căn lề",
  alignLeft: "Căn trái",
  alignCenter: "Căn giữa",
  alignRight: "Căn phải",
  alignJustify: "Căn đều",

  bulletList: "Danh sách dấu chấm",
  orderedList: "Danh sách đánh số",
  taskList: "Danh sách việc cần làm",
  quote: "Trích dẫn",
  divider: "Đường kẻ ngang",

  markdownMenu: "Markdown",
  importMarkdown: "Nhập Markdown (.md)",
  exportMarkdown: "Xuất Markdown (.md)",

  codeBlock: "Khối mã",
  codeBlockDescription: "Mã có tô màu cú pháp",
  codeLanguageAuto: "tự động",

  details: "Khối thu gọn",
  detailsDescription: "Phần nội dung đóng mở được",

  emoji: "Emoji",
  emojiSearch: "Tìm emoji",

  image: "Hình ảnh",
  imageDescription: "Tải ảnh lên",
  imageAlt: "Mô tả ảnh",
  imageAltPlaceholder: "Mô tả nội dung ảnh",
  imageDelete: "Xoá ảnh",
  imageTooLarge: 'Ảnh "{name}" vượt quá {size} MB',

  table: "Bảng",
  tableDescription: "Bảng {rows}×{cols}",
  tableRowAbove: "Thêm hàng phía trên",
  tableRowBelow: "Thêm hàng phía dưới",
  tableRowDelete: "Xoá hàng",
  tableColumnLeft: "Thêm cột bên trái",
  tableColumnRight: "Thêm cột bên phải",
  tableColumnDelete: "Xoá cột",
  tableMergeCells: "Gộp ô",
  tableSplitCell: "Tách ô",
  tableHeaderRow: "Bật/tắt hàng tiêu đề",
  tableDelete: "Xoá bảng",

  callout: "Khối ghi chú",
  calloutDescription: "Ghi chú nổi bật",
  "callout.info": "Thông tin",
  "callout.tip": "Mẹo",
  "callout.success": "Thành công",
  "callout.warning": "Cảnh báo",
  "callout.danger": "Nguy hiểm",
  calloutDelete: "Xoá khối ghi chú",

  video: "Video",
  videoDescription: "YouTube, Vimeo hoặc mp4",
  videoPlaceholder: "Dán link YouTube, Vimeo hoặc .mp4",
  videoEmbed: "Nhúng",
  videoDelete: "Xoá video",

  html: "HTML",
  htmlDescription: "Khối HTML thô",
  htmlPreview: "Xem trước HTML",
  htmlDelete: "Xoá khối HTML",

  fontSize: "Cỡ chữ",
  fontFamily: "Phông chữ",
  fontDefault: "Mặc định",
  lineHeight: "Giãn dòng",
  indent: "Tăng thụt lề",
  outdent: "Giảm thụt lề",
  superscript: "Chỉ số trên",
  subscript: "Chỉ số dưới",

  embed: "Nhúng",
  embedDescription: "Bản đồ, Figma, CodePen, Spotify…",
  map: "Bản đồ",
  mapDescription: "Google Maps hoặc OpenStreetMap",
  embedPlaceholder: "Dán link hoặc mã <iframe>",
  embedUnsupported: "Không nhúng được địa chỉ này",
  embedHeight: "Chiều cao",
  embedDelete: "Xoá khối nhúng",
  embedOpen: "Mở trang gốc",

  words: "{count} từ",
  characters: "{count} ký tự",
  charactersLimit: "{count}/{limit} ký tự",
};

export const locales = { en, vi } satisfies Record<string, Messages>;
export type LocaleName = keyof typeof locales;

/**
 * Looks up a message. Keys outside the built-in set are allowed, so a custom feature can bring its
 * own: pass them in the editor's `messages`. A missing key falls back to English, then to the key.
 */
export type Translate = (
  key: MessageKey | (string & {}),
  vars?: Record<string, string | number>,
) => string;

/** A label: plain text, or a function of the translator for text that follows the editor's locale. */
export type Text = string | ((t: Translate) => string);

export function createTranslator(
  locale: LocaleName = "en",
  messages?: Partial<Record<string, string>>,
): Translate {
  const table: Record<string, string | undefined> = { ...en, ...locales[locale], ...messages };
  return (key, vars) => {
    const message = table[key] ?? key;
    return vars
      ? message.replace(/\{(\w+)\}/g, (match, name: string) =>
          name in vars ? String(vars[name]) : match,
        )
      : message;
  };
}

const english = createTranslator("en");

export function resolveText(text: Text, t: Translate): string;
export function resolveText(text: Text | undefined, t: Translate): string | undefined;
export function resolveText(text: Text | undefined, t: Translate) {
  return typeof text === "function" ? text(t) : text;
}

declare module "@tiptap/core" {
  interface Storage {
    i18n: { translate: Translate };
  }
}

/** Holds the editor's translator on `editor.storage.i18n`. `<Editor>` adds it for you. */
export const I18n = Extension.create<{ translate: Translate }>({
  name: "i18n",

  addOptions() {
    return { translate: english };
  },

  addStorage() {
    return { translate: this.options.translate };
  },
});

/** The translator of an editor: its locale and messages, or English when it has none. */
export function getTranslator(editor: Editor | null | undefined): Translate {
  return editor?.storage.i18n?.translate ?? english;
}

/** Display name of a slash menu group: `slashGroup.<name>` when there is one, else the name. */
export function slashGroupLabel(group: string, t: Translate): string {
  const key = `slashGroup.${group}`;
  const label = t(key);
  return label === key ? group : label;
}
