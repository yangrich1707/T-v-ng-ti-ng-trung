// CHỈ DÙNG KHI KIỂM THỬ: máy kiểm thử không có giọng đọc → giả lập speechSynthesis (đọc "xong" sau 700ms)
module.exports = () => {
  const voices = [{ name: "Test zh", lang: "zh-CN", voiceURI: "tzh", localService: true }, { name: "Test en", lang: "en-US", voiceURI: "ten", localService: true }];
  let cur = null, t = null;
  const synth = { speaking: false, paused: false, getVoices: () => voices, addEventListener() {},
    speak(u) { cur = u; window.__spoken = (window.__spoken || []).concat([{ text: u.text, rate: u.rate }]); t = setTimeout(() => { cur = null; u.onend && u.onend(); }, 700); },
    cancel() { clearTimeout(t); if (cur) { const u = cur; cur = null; u.onerror && u.onerror({}); } }, resume() {}, pause() {} };
  Object.defineProperty(window, "speechSynthesis", { value: synth });
  window.SpeechSynthesisUtterance = function (text) { this.text = text; };
};
