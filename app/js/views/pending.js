// Các mục chưa triển khai ở bản này: nói rõ, không làm giao diện giả.
import { icon } from "../ui/ui.js";

const INFO = {
  sentences: { title: "Luyện câu", ic: "chat", step: "bước 4",
    plan: ["1.385 câu Việt–Trung–Anh có sẵn, lọc theo cấp", "Nghe câu, ẩn/hiện bản dịch và pinyin/IPA", "Đọc thành tiếng có ghi âm, đánh dấu câu khó, ôn câu đã học"],
    old: { href: "../index.html", label: "Luyện câu ở trang cũ" } },
  listening: { title: "Luyện nghe", ic: "headphones", step: "bước 4",
    plan: ["Nghe từng câu, chỉnh tốc độ, phát lại", "Ẩn/hiện transcript, nghe và điền từ còn thiếu", "Lưu đoạn nghe khó, theo dõi tiến độ nghe"] },
  shadowing: { title: "Shadowing Studio", ic: "mic", step: "bước 5–6",
    plan: ["7 chế độ: Listen, Repeat, Shadowing, Recording, Blind, Slow, Loop", "Ghi âm theo từng câu, nghe xen kẽ bản gốc và bản ghi", "Dán link YouTube: nhúng video, nhập transcript (dán từ YouTube, SRT/VTT), đồng bộ và highlight câu"] },
};

export async function render(root, ctx) {
  const i = INFO[ctx.route];
  root.innerHTML = `<div class="page-head"><div><h1>${i.title}</h1><p class="sub">Chưa có trong bản này — sẽ làm ở ${i.step}</p></div></div>
  <section class="card"><div class="state" style="padding:28px 10px">${icon(i.ic, "state-ic")}
    <h3>Đang xây dựng</h3><p>Mục này chưa hoạt động nên không hiển thị nút bấm nào. Dự kiến gồm:</p>
    <ul style="text-align:left;max-width:460px;margin:6px auto 0;padding-left:20px;display:grid;gap:4px;color:var(--ink-2)">${i.plan.map((p) => `<li>${p}</li>`).join("")}</ul>
    ${i.old ? `<a class="btn btn-ghost" style="margin-top:12px" href="${i.old.href}">${i.old.label} ↗</a>` : ""}
  </div></section>`;
}
