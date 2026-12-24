/* Bociek, site içi demo katmanı.
   Uygulamanın kendi kodu değişmez. Bu dosya ondan önce yüklenir ve tarayıcının ses ile mikrofon kapılarını kapatır:
   - Sesli okuma: gerçek motor yerine sessiz bir taklit. Okunacak Lehçe metin altyazı olarak görünür, okuma süresi kadar bekler, sonra "bitti" der.
   - Arayüz sesleri, konuşma tanıma, ses kaydı: tarayıcıda yokmuş gibi görünür, uygulama kendi "yok" yolunu izler.
   Kaynak: mertyucesoy-kaynak/araclar/bociek-demo.js. Siteye bociek_demo.py kopyalar. */
(() => {
  'use strict';
  let cur = null, tm = 0, box = null; const queue = [];
  const ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/></svg>';
  const show = text => {
    if (!document.body) return;
    if (!box) { box = document.createElement('div'); box.id = 'demoCap'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    box.innerHTML = ICON + '<span lang="pl"></span>'; box.lastChild.textContent = text; box.hidden = false;
  };
  // Gerçek tarayıcıda da yarıda kesilen okuma "error" olayı verir; uygulama ikisini aynı yere bağlıyor
  const finish = how => {
    clearTimeout(tm); const u = cur; cur = null; if (box) box.hidden = true;
    if (u) { const f = how === 'end' ? u.onend : u.onerror || u.onend; if (typeof f === 'function') setTimeout(() => f.call(u, {type: how, utterance: u}), 0); }
    if (how === 'end' && queue.length) start(queue.shift());
  };
  const start = u => { cur = u; show(u.text); tm = setTimeout(() => finish('end'), Math.min(6000, (1300 + 75 * String(u.text).length) / (u.rate || 1))); };
  const synth = {
    paused: false, onvoiceschanged: null,
    get pending() { return queue.length > 0; },
    get speaking() { return !!cur; },
    getVoices: () => [{name: 'Demo (muted)', lang: 'pl-PL', voiceURI: 'demo-sessiz', localService: true, default: true}],
    speak(u) { if (cur) queue.push(u); else start(u); },      // gerçek motor gibi: konuşurken gelen okuma sıraya girer
    cancel() { queue.length = 0; if (cur) finish('error'); },
    pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}
  };
  const def = (o, k, v) => { try { Object.defineProperty(o, k, {configurable: true, writable: true, value: v}); } catch (e) {} };
  def(window, 'speechSynthesis', synth);
  def(window, 'SpeechSynthesisUtterance', function (text) { this.text = text == null ? '' : String(text); this.lang = ''; this.rate = 1; this.pitch = 1; this.volume = 1; this.voice = null; this.onend = this.onerror = null; });
  for (const k of ['SpeechRecognition', 'webkitSpeechRecognition', 'AudioContext', 'webkitAudioContext', 'MediaRecorder']) def(window, k, undefined);
  def(HTMLMediaElement.prototype, 'play', () => Promise.resolve());

  const css = document.createElement('style');
  css.textContent = '#demoCap{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);max-width:calc(100% - 28px);z-index:2147483000;display:flex;align-items:center;gap:8px;padding:8px 14px 8px 11px;border-radius:999px;background:rgba(20,20,26,.94);color:#fff;font:600 15px/1.25 Figtree,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.28);pointer-events:none}#demoCap[hidden]{display:none}#demoCap svg{flex:none;opacity:.7}li:has(>#installState),#installRow{display:none!important}html,body{overscroll-behavior:contain}';
  document.head.appendChild(css);

  // Demo İngilizce açılır. Bu tarayıcıda demonun Türkçe günlerinden kalmış bir kayıt varsa dili bir kez İngilizceye çevirir; sonra Ayarlar'dan seçilen dil kalır.
  try { const K = 'lehce-telaffuz.v1', F = 'bociek-demo.en', raw = localStorage.getItem(K); if (raw && !localStorage.getItem(F)) { const o = JSON.parse(raw); if (o && o.lang !== 'en') { o.lang = 'en'; localStorage.setItem(K, JSON.stringify(o)); } } localStorage.setItem(F, '1'); } catch (e) {}
  // Sitedeki telefonun ekranı açık temada; demo da ilk açılışta öyle başlar (Ayarlar'dan değiştirilebilir)
  try { if (!localStorage.getItem('lehce-telaffuz.v1')) document.documentElement.dataset.theme = 'light'; } catch (e) {}
  addEventListener('DOMContentLoaded', () => { try { if (FIRST_RUN && state.theme === 'system') { state.theme = 'light'; applyTheme(); } } catch (e) {} });

  // Çerçevenin içindeyken Esc, sayfaya "kapat" der
  addEventListener('keydown', e => { if (e.key === 'Escape' && !e.defaultPrevented && parent !== window && !document.querySelector('dialog[open]')) parent.postMessage('bociek:kapat', location.origin); });      // uygulamanın kendi penceresi açıksa Esc onundur
  // Sayfa demoyu kapatınca oynayan diyalog, alıştırma ve okuma durur
  addEventListener('message', e => { if (e.origin !== location.origin || e.data !== 'bociek:dur') return; for (const f of ['stopDialog', 'stopPrac', 'stopSpeech']) try { window[f](); } catch (x) {} });
})();
