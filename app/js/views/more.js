// Menu "Thêm" trên điện thoại: các mục không nằm ở thanh dưới.
import { icon } from "../ui/ui.js";
export async function render(root) {
  const items = [["sentences", "chat", "Luyện câu"], ["listening", "headphones", "Luyện nghe"], ["youtube", "video", "YouTube Shadowing"], ["stats", "chart", "Thống kê"], ["settings", "settings", "Cài đặt"]];
  root.innerHTML = `<div class="page-head"><div><h1>Thêm</h1></div></div>
  <section class="card more-list">${items.map(([id, ic, l]) => `<a href="#/${id}">${icon(ic)}<span>${l}</span>${icon("right")}</a>`).join("")}
  <a href="../">${icon("layers")}<span>Mở trang cũ</span>${icon("right")}</a></section>`;
}
