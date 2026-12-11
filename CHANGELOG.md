# Changelog

Mỗi phiên bản có một mục `## X.Y.Z`. Khi phát hành, workflow `release` lấy đúng mục của phiên bản đó làm ghi chú cho GitHub release (xem `RELEASING.md`).

## 0.3.2

### Thêm

- Prop `toolbarRows` của `<Editor>` (và `rows` của `<Toolbar>`): số hàng nút tối đa, mặc định 1. Với `toolbarRows={2}`, các nhóm lấp đầy hàng đầu rồi tới hàng sau, chỉ phần không vừa hàng nào mới vào nút `⋯`. Mỗi hàng bắt đầu không có vạch ngăn.

### Sửa

- Editor hẹp không còn thanh cuộn ngang: bản sao ẩn dùng để đo toolbar (rộng bằng cả toolbar) giờ neo bên phải, phần thừa tràn về bên trái, nơi không tạo vùng cuộn.
- Menu Insert mở từ mép phải nút, như nút `⋯` và menu Markdown, nên không tràn ra ngoài editor hẹp.

## 0.3.1

### Sửa

- Mở HTML từ editor khác không còn mất video: `<iframe>` YouTube/Vimeo (như `iframe.ql-video` của Quill, mã nhúng dán vào) và `<video src>` thành khối video. Trước đây chúng bị bỏ qua, lưu lại là mất. `<iframe>` của trang trong danh sách `embed` thành khối nhúng (giữ `height`). Iframe của trang khác vẫn bị bỏ như cũ.
- `getHTML()` của video và khối nhúng có thêm `<iframe>` (hoặc `<video>`) bên trong `<div data-type>`, giống hệt `cheese-editor/render`, nên HTML đã lưu vẫn phát được ở trang hiển thị HTML trực tiếp. Mở lại thì editor chỉ đọc `data-*`, nội dung bên trong bị bỏ qua.
- Thuộc tính của node tạo bằng `createNodeFeature` không còn ghi đè giá trị mà rule đọc HTML tìm được khi phần tử không có `data-*`.

### Thêm

- `createNodeFeature` nhận `parseHTML` (đọc thêm dạng HTML khác) và `renderHTML` (nội dung bên trong khi xuất HTML, cho node atom). Export type `NodeParseRule`.

### Khác

- Test không tải iframe qua mạng nữa (`disableIframePageLoading` của happy-dom).

## 0.3.0

### Thêm

- Feature mới, mỗi cái một subpath, cần thì import:
  - `cheese-editor/font`: `fontFamily()` và `fontSize()`.
  - `cheese-editor/line-height`: `lineHeight()`.
  - `cheese-editor/indent`: `indent()`, phím Tab và Shift+Tab, lồng mục trong danh sách.
  - `cheese-editor/superscript`: `superscript()` và `subscript()`. Markdown lưu chúng dạng `<sup>`/`<sub>`.
  - `cheese-editor/embed`: `embed()` nhúng iframe từ bản đồ (Google Maps, OpenStreetMap), Figma, CodePen, CodeSandbox, Spotify, SoundCloud, Loom. Dùng một danh sách trang được phép chung với `render`.
  - `cheese-editor/character-count`: `characterCount()` và `<CharacterCount />`.
- `cheese-editor/render` hiển thị được cỡ chữ, phông chữ, giãn dòng, thụt lề, `<sup>`/`<sub>` và khối nhúng. Có thêm tuỳ chọn `embedHosts`. Giá trị không hợp lệ bị bỏ qua.
- Nhóm toolbar `font`, đứng sau nhóm danh sách.
- Hai feature dùng chung một extension (như `TextStyle`) chỉ nạp nó một lần.
- i18n: tiếng Anh (`en`, mặc định) và tiếng Việt (`vi`) cho mọi chữ của editor: toolbar, menu `/`, bubble menu, placeholder, tooltip, tên cho trình đọc màn hình. Prop `locale` đổi được khi editor đang chạy. Prop `messages` đổi từng câu, thêm ngôn ngữ khác, hoặc chứa chữ cho feature custom. Export `en`, `vi`, `createTranslator`, `getTranslator`, `resolveText`.
- `title` và `description` của slash item, `toolbar.title` và `slash.title` của `createNodeFeature` nhận thêm dạng hàm `(t) => t("key")`. Chuỗi thường vẫn dùng được như trước.
- Toolbar giữ trên một hàng: nhóm nào không vừa thì vào nút `⋯`. Nút Insert và menu Markdown luôn hiện.
- Tooltip riêng thay cho `title` của trình duyệt: hiện nhanh hơn, có phím tắt (`Ctrl+B`, `⌘B`).

### Thay đổi

- Toolbar trông khác: icon 18px đậm hơn, nút 32px, vạch ngăn giữa các nhóm gọn hơn, nút Insert dùng màu nhấn.
- Màu chữ và tô nền là nút tách đôi: icon áp màu vừa dùng, ▾ mở bảng màu.
- Hai nút import và export Markdown gộp thành một menu Markdown. Id của toolbar item đổi từ `importMarkdown`/`exportMarkdown` thành `markdown`.
- Quote và divider chuyển vào menu Insert khi `insertMenu` bật.
- `filterSlashItems(items, query, t?)` nhận thêm translator, và khớp cả tên đã dịch lẫn tên tiếng Anh.
- `ToolbarButton` không còn đặt thuộc tính `title`. Chữ tooltip nằm ở `data-ce-tooltip`, tên đọc được vẫn là `aria-label`.

## 0.2.0

Gồm cả các thay đổi của 0.1.1 (bản đó chưa lên được npm).

### Thay đổi

- Link không còn mặc định `target="_blank" rel="noopener noreferrer nofollow"` (mặc định của Tiptap). Link mới không có `target` và `rel`, nên công cụ tìm kiếm theo được link nội bộ. Popover link có thêm ô "Open in new tab", bật lên thì link có `target="_blank" rel="noopener noreferrer"`. Nội dung đã lưu không bị sửa: link cũ vẫn giữ `nofollow` cho tới khi được sửa lại.

### Thêm

- `cheese-editor/html-block`: khối HTML thô, giữ nguyên như đã viết. Editor hiện mã nguồn và preview trong iframe sandbox không chạy script. `getHTML()` lưu nó trong thuộc tính `data-html`, nên không có gì của nó chạy trong editor. HTML được mở với `<div data-type="html-block">…</div>` cũng thành khối HTML, tiện khi import.
- `cheese-editor/render`: tuỳ chọn `rawHtml` (`true` hoặc một hàm) để render khối HTML. Mặc định khối HTML bị bỏ qua, hoặc đi qua `sanitize` nếu có.

## 0.1.1

### Sửa

- Hộp chọn file (`pickFiles`, dùng cho chèn ảnh và import markdown) không còn treo mãi khi người dùng đóng hộp thoại mà không chọn file.

### Khả năng tiếp cận

- Vùng soạn thảo có tên đọc được bằng trình đọc màn hình và được báo là nhiều dòng (`aria-multiline`). Đặt tên bằng prop `label` (mặc định `"Rich text editor"`).
- Toolbar có tên (prop `toolbarLabel`, mặc định `"Formatting"`).
- Nút mở popover có `aria-haspopup`, và `aria-controls` trỏ tới panel khi nó đang mở.
- `editorOptions.editorProps.attributes` được gộp với các thuộc tính trên thay vì thay thế chúng, và vẫn ghi đè được nếu trùng tên.

### Khác

- README: thêm hướng dẫn cài đặt và link demo, chuyển phần lệnh phát triển xuống cuối.
- Playground: thêm tab "preview" hiển thị nội dung bằng `cheese-editor/render` và `cheese-editor/prose.css`, và được đưa lên GitHub Pages.
- Quy trình phát hành: ghi chú của GitHub release lấy từ file này.

## 0.1.0

Bản đầu tiên.

- Editor dựng từ các feature độc lập (`basicKit`, `image`, `table`, `code-block`, `callout`, `details`, `video`, `emoji`, markdown) trên Tiptap v3, có slash menu, bubble menu và drag handle. `createNodeFeature()` để thêm component tuỳ ý.
- `cheese-editor/render`: đổi nội dung JSON thành HTML mà không cần React hay Tiptap. Text được escape, URL và màu chỉ nhận giá trị an toàn, video chỉ nhúng YouTube và Vimeo từ id. Kèm `toPlainText`, `dataNode`, `createEmojiResolver`.
- `cheese-editor/prose.css`: kiểu chữ cho nội dung đã render.
