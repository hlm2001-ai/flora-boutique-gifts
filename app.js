// Flora Boutique — Gift studio (same flow as the Lazord studio, rebuilt in 3D)
// ✦ Brand contact links shown under the gift letter. Leave '' to hide a button.
const BRAND = { instagram: 'floora.boutiqu', whatsapp: '96897603587' }; // e.g. instagram: 'flora.boutique', whatsapp: '968XXXXXXXX'
const $ = id => document.getElementById(id);
const body = document.body;

const strings = {
  ar: { change: 'تغيير اللغة · EN', title: 'اصنعي إهداءً من القلب', sub: 'اختاري كلماتك، وامنحي من تحبين لحظة لا تُنسى.', from: 'من', to: 'إلى', fromPH: 'اسم المرسِل', toPH: 'اسم المستلِم', occasion: 'المناسبة', message: 'رسالة الإهداء', messagePH: 'اكتبي رسالة خاصة بك، أو اختاري من الرسائل الجاهزة…', preview: 'معاينة الهدية', make: 'إنشاء رابط الإهداء', result: 'رابط الإهداء جاهز', resultHint: 'هذا الرابط مستقل ويحفظ الأسماء والرسالة كما هي.', copy: 'نسخ الرابط', wa: 'واتساب', open: 'فتح الرابط', copied: 'تم نسخ الرابط.', copyFail: 'حددي الرابط وانسخيه يدويًا.', local: 'هذه معاينة محلية. انشري الموقع أولًا قبل مشاركة الرابط.', mini: 'معاينة البطاقة', empty: 'كلمات جميلة تُكتب من القلب…', eyebrow: 'A GIFT FOR YOU', giftTitle: 'هديةٌ تليق بكِ', giftSubtitle: 'في هذا الصندوق لمسةٌ من الأناقة، اختيرت لكِ بكل حب.', tap: 'المسي الصندوق لفتح هديتك ✦', drag: 'اسحبي لتدوير الصندوق', sign: 'مع كل الحب،', vFrom: 'هديةٌ لكِ من {f}', vSub: 'من فلورا بوتيك، بكل حب', enter: 'افتحي هديتك ✦', sound: 'شغّلي الصوت لتجربة أجمل', replay: 'فتح الإهداء مرة أخرى', back: 'العودة للتعديل', share: 'هديةٌ من فلورا بوتيك تنتظركِ 💜✨', flip: 'اقلبي البطاقة', unflip: 'عودي للرسالة', brandNote: 'فلورا بوتيك · أناقةٌ لا يحدّها زمن', ig: 'تابعينا على إنستغرام', waOrder: 'اطلبي عبر واتساب' },
  en: { change: 'Language · العربية', title: 'Create a gift from the heart', sub: 'A few thoughtful words can turn a moment into a memory.', from: 'From', to: 'To', fromPH: 'Sender’s name', toPH: 'Recipient’s name', occasion: 'Occasion', message: 'Gift message', messagePH: 'Write your own message, or choose a ready-made dedication…', preview: 'Preview gift', make: 'Create gift link', result: 'Your gift link is ready', resultHint: 'This unique link keeps the names and message exactly as created.', copy: 'Copy link', wa: 'WhatsApp', open: 'Open link', copied: 'Link copied.', copyFail: 'Select the link and copy it manually.', local: 'This is a local preview. Publish the website before sharing the link.', mini: 'Card preview', empty: 'Beautiful words, written from the heart…', eyebrow: 'A GIFT FOR YOU', giftTitle: 'A gift as timeless as you', giftSubtitle: 'Inside this box, a touch of elegance chosen with love.', tap: 'Tap the box to open ✦', drag: 'Drag to turn the box', sign: 'With love,', vFrom: 'A gift for you from {f}', vSub: 'Wrapped by Flora Boutique', enter: 'Open your gift ✦', sound: 'Turn your sound on for the full experience', replay: 'Open your gift again', back: 'Back to editing', share: 'A gift from Flora Boutique awaits you 💜✨', flip: 'Turn the card', unflip: 'Back to the message', brandNote: 'Flora Boutique · timeless elegance since 2019', ig: 'Follow us on Instagram', waOrder: 'Order on WhatsApp' },
};

const occasions = [
  ['birthday', 'عيد ميلاد', 'Birthday', ['في يوم ميلادك، أتمنى لكِ عامًا يشبه قلبك؛ مليئًا بالفرح، والحب، والأشياء الجميلة. كل عام وأنتِ بخير.', 'لأن يومك يستحق أن يكون مختلفًا، اخترت لكِ شيئًا صغيرًا يحمل الكثير من الحب. كل عام وأنتِ أجمل حكاية.'], ['May this new year of your life be as beautiful as your heart, filled with love, laughter and lovely little moments. Happy birthday!', 'Because your day deserves a little extra magic, here is a small gift carrying so much love. Happy birthday!']],
  ['graduation', 'تخرّج', 'Graduation', ['مبارك تخرّجك! لكل تعبٍ ثمرة، ولكل حلمٍ لحظة يتحقق فيها. فخورة بكِ وبكل خطوة أوصلتك إلى هنا.', 'اليوم تُغلقين فصلًا جميلًا، وتبدئين حكاية أجمل. مبارك التخرج، وعقبال أحلام أكبر وإنجازات أجمل.'], ['Congratulations on your graduation! Every effort has led to this beautiful moment. I am so proud of you and everything you have achieved.', 'One beautiful chapter closes, and an even more wonderful story begins. Congratulations on your graduation!']],
  ['wedding', 'زواج أو خطوبة', 'Wedding or engagement', ['بارك الله لكما وجمع بينكما في خير، وجعل أيامكما مليئة بالمودة والرحمة والفرح. ألف مبارك.', 'لبدايةٍ تشبه الورد، وحكايةٍ يكبر فيها الحب كل يوم. أتمنى لكما عمرًا جميلًا مليئًا بالسعادة.'], ['May your new chapter be filled with kindness, love and countless beautiful memories. Congratulations!', 'To a beautiful beginning and a lifetime of growing love. Wishing you both endless happiness.']],
  ['thanks', 'شكر وتقدير', 'Thank you', ['بعض الأشخاص يجعلون الحياة ألطف بمجرد وجودهم. شكرًا لكِ على كل ما قدمتِه، وعلى الأثر الجميل الذي تتركينه.', 'قد لا تكفي الكلمات للتعبير عن امتناني، لكن هذه الهدية تحمل جزءًا صغيرًا من شكري الكبير لكِ.'], ['Some people make life a little brighter simply by being in it. Thank you for your kindness and the beautiful difference you make.', 'Words may never be enough, but this little gift carries a heartfelt thank you for everything you do.']],
  ['love', 'حب ومودة', 'Love', ['أهديكِ شيئًا بسيطًا، يحمل من المحبة أكثر مما تستطيع الكلمات أن تقول. لكِ في القلب مكان لا يشبه أحدًا.', 'لأنكِ من التفاصيل الجميلة في حياتي، أردت أن أصنع لكِ لحظة صغيرة من الفرح، تليق بقلبك.'], ['A little something for someone who means so much. You have a place in my heart that no one else could fill.', 'Because you are one of the loveliest details in my life, I wanted to give you a small moment of happiness.']],
  ['friendship', 'صداقة', 'Friendship', ['للصديقة التي تجعل الأيام العادية أجمل، واللحظات الصغيرة ذكرى لا تُنسى. ممتنة لوجودك في حياتي.', 'أجمل الهدايا هي الأشخاص الذين نجد فيهم الأمان والفرح. وأنتِ واحدة من أجمل هدايا الحياة لي.'], ['To the friend who makes ordinary days brighter and little moments unforgettable. I am so grateful for you.', 'The greatest gifts are the people who bring us comfort and joy. You are one of the loveliest gifts life has given me.']],
  ['eid', 'العيد', 'Eid', ['كل عام وأنتِ بخير، أعاد الله عليكِ العيد بالفرح والبركة، وملأ قلبك بالطمأنينة والسعادة. عيدك مبارك.', 'من القلب إلى القلب، أطيب الأمنيات بعيد جميل، وأيام تحمل لكِ ما تتمنين وأكثر.'], ['Eid Mubarak! May this blessed occasion fill your heart with peace, joy and countless blessings.', 'From my heart to yours, wishing you a beautiful Eid and days filled with everything you hope for.']],
  ['mother', 'للأم', 'For Mum', ['إلى من كان حبها أول حكاياتي وأجملها، شكرًا لكل دعاء واحتواء وحنان. حفظكِ الله لي يا أمي.', 'كل الهدايا صغيرة أمام عظيم حبك. لكِ كل الامتنان، وكل الدعوات، وكل الحب يا أمي.'], ['To the one whose love was my first and most beautiful story. Thank you for every prayer, every hug and every act of kindness.', 'No gift could ever match the love you have given me. All my gratitude and love, always, Mum.']],
  ['newbaby', 'مولود جديد', 'New baby', ['الحمد لله على تمام النعمة. بارك الله لكم في المولود، وجعله من الصالحين، وملأ بيتكم فرحًا وسعادة.', 'مبارك هذه الحكاية الجديدة، وأهلًا بروح صغيرة ستملأ أيامكم حبًا وبهجة.'], ['Congratulations on your little blessing! May your baby bring endless joy, love and beautiful memories to your home.', 'Welcome to a wonderful new chapter, and to the little soul who will fill your days with love.']],
  ['achievement', 'نجاح وإنجاز', 'Achievement', ['مبارك هذا الإنجاز الجميل! تستحقين كل ما وصلتِ إليه، وأتمنى أن يكون بداية لمزيد من النجاحات.', 'أنتِ دليل على أن الأحلام تستحق السعي. فخورة بكِ، وبكل ما صنعتِه بإصرارك.'], ['Congratulations on this wonderful achievement! You deserve every bit of your success, and I hope this is only the beginning.', 'You are proof that dreams are worth working for. I am proud of you and all you have accomplished.']],
  ['recovery', 'سلامة وشفاء', 'Get well soon', ['سلامتكِ، أسأل الله أن يلبسكِ ثوب الصحة والعافية، ويعيد إليكِ نشاطك وابتسامتك الجميلة.', 'أرسل لكِ دعوة من القلب، وهدية صغيرة تحمل أطيب الأمنيات بالشفاء والراحة.'], ['Wishing you a gentle recovery and brighter days ahead. May you feel stronger and better with every passing day.', 'Sending you a little gift, a heartfelt wish for healing, and so much love.']],
  ['justbecause', 'بدون مناسبة', 'Just because', ['ليس لكل هدية مناسبة، فأحيانًا يكفي أن يكون وجودك في حياتي سببًا للاحتفال. أتمنى أن ترسم هذه الهدية ابتسامة على وجهك.', 'هدية صغيرة، لا لسببٍ سوى أنكِ تستحقين الأشياء الجميلة، اليوم وكل يوم.'], ['Not every gift needs an occasion. Sometimes, your presence in my life is reason enough to celebrate. I hope this makes you smile.', 'A little gift, simply because you deserve beautiful things, today and every day.']],
  ['custom', 'رسالة خاصة', 'Custom message', [], []],
];

const musicTracks = [{ id: '1', sec: 20, audio: 'music/song-5.mp3' }, { id: '2', sec: 54, audio: 'music/song-6.mp3' }, { id: '3', sec: 19, audio: 'music/song-7.mp3' }, { id: '4', sec: 60, audio: 'music/song-8.mp3' }, { id: '5', sec: 31, audio: 'music/song-9.mp3' }, { id: '6', sec: 60, audio: 'music/song-10.mp3' }, { id: '7', sec: 21, audio: 'music/song-11.mp3' }, { id: '8', sec: 35, audio: 'music/song-12.mp3' }, { id: '9', sec: 34, audio: 'music/song-13.mp3' }, { id: '10', sec: 13, audio: 'music/song-14.mp3' }, { id: '11', sec: 18, audio: 'music/song-15.mp3' }];
const YT = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be'];

let lang = 'ar', giftData = null, isPreview = false, activeTemplate = -1, uploadedQR = '', qrBusy = false, stage = null, revealed = false;
const t = () => strings[lang];
const txt = (id, v) => { $(id).textContent = v; };

/* ---------------- scalloped frames ---------------- */
function scallopD(x, y, w, h, amp, period, nFix) {
  const r = Math.min(w, h) * .07, seg = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
  const per = seg.reduce((a, b) => a + b, 0), n = nFix || Math.round(per / period), P = per / n, N = Math.max(200, Math.round(per / 3));
  let d = 'M';
  for (let i = 0; i < N; i++) {
    const s = (i / N) * per; let q = s, k = 0; while (q > seg[k] && k < 7) { q -= seg[k]; k++; }
    const a = q / r; let px, py, nx, ny;
    switch (k) {
      case 0: px = x + r + q; py = y; nx = 0; ny = 1; break;
      case 1: px = x + w - r + Math.sin(a) * r; py = y + r - Math.cos(a) * r; nx = -Math.sin(a); ny = Math.cos(a); break;
      case 2: px = x + w; py = y + r + q; nx = -1; ny = 0; break;
      case 3: px = x + w - r + Math.cos(a) * r; py = y + h - r + Math.sin(a) * r; nx = -Math.cos(a); ny = -Math.sin(a); break;
      case 4: px = x + w - r - q; py = y + h; nx = 0; ny = -1; break;
      case 5: px = x + r - Math.sin(a) * r; py = y + h - r + Math.cos(a) * r; nx = Math.sin(a); ny = -Math.cos(a); break;
      case 6: px = x; py = y + h - r - q; nx = 1; ny = 0; break;
      default: px = x + r - Math.cos(a) * r; py = y + r - Math.sin(a) * r; nx = Math.cos(a); ny = Math.sin(a);
    }
    const off = amp * (1 - Math.cos(2 * Math.PI * s / P)) / 2;
    d += `${(px + nx * off).toFixed(1)},${(py + ny * off).toFixed(1)} ${i ? '' : 'L'}`;
  }
  return d + 'Z';
}
function drawFrame(card) {
  const svg = card.querySelector('.frame'); const w = card.offsetWidth, h = card.offsetHeight; if (!w || !h) return;
  const id = card.id, r = 20, i1 = 12, i2 = 18;
  const corner = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 22V8a8 8 0 0 1 8-8h14" fill="none" stroke="#5b134f" stroke-width="1.4"/><path d="M6 6l4 0 0 4z" fill="#b07cc6"/></g>`;
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.innerHTML = `<defs><linearGradient id="pg${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdfbf7"/><stop offset=".6" stop-color="#f7f1f2"/><stop offset="1" stop-color="#efe6ee"/></linearGradient></defs>
  <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" fill="url(#pg${id})"/>
  <rect x="${i1}" y="${i1}" width="${w - 2 * i1}" height="${h - 2 * i1}" rx="${r - 8}" fill="none" stroke="#5b134f" stroke-width="1.2"/>
  <rect x="${i2}" y="${i2}" width="${w - 2 * i2}" height="${h - 2 * i2}" rx="${r - 12}" fill="none" stroke="#b07cc6" stroke-width=".8" stroke-dasharray="1 4" stroke-linecap="round"/>
  ${corner(24, 24, 1, 1)}${corner(w - 24, 24, -1, 1)}${corner(24, h - 24, 1, -1)}${corner(w - 24, h - 24, -1, -1)}`;
}
const ro = new ResizeObserver(es => es.forEach(e => drawFrame(e.target)));
ro.observe($('miniCard')); ro.observe($('giftCard'));

/* ---------------- language & studio ---------------- */
function setLanguage(l) { lang = l === 'en' ? 'en' : 'ar'; document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }
function setMode(m) {
  body.classList.remove('mode-intro', 'mode-studio', 'mode-gift-closed', 'mode-letter');
  body.classList.add('mode-' + m);
  if (stage) stage.setMode(m === 'gift-closed' ? 'gift' : m);
}
function showStudio(l) {
  setLanguage(l); $('language').hidden = true; $('studio').hidden = false; setMode('studio'); scrollTo(0, 0);
  const s = t(), map = { changeLang: 'change', studioTitle: 'title', studioSub: 'sub', fromLabel: 'from', toLabel: 'to', occasionLabel: 'occasion', messageLabel: 'message', preview: 'preview', makeLink: 'make', resultTitle: 'result', copyLink: 'copy', whatsapp: 'wa', openLink: 'open', miniLabel: 'mini', miniToLabel: 'to', miniFromLabel: 'from' };
  for (const [id, k] of Object.entries(map)) txt(id, s[k]);
  $('from').placeholder = s.fromPH; $('to').placeholder = s.toPH; $('message').placeholder = s.messagePH;
  const oldOcc = $('occasion').value;
  $('occasion').replaceChildren(...occasions.map(o => new Option(o[lang === 'ar' ? 1 : 2], o[0])));
  $('occasion').value = oldOcc || occasions[0][0];
  $('miniSign').innerHTML = `${s.sign}<b>Flora</b>`;
  renderTemplates(); invalidate(); updateMini(); setupMusicUI();
}
function renderTemplates() {
  const o = occasions.find(x => x[0] === $('occasion').value) || occasions.at(-1), msgs = o[lang === 'ar' ? 3 : 4];
  $('templates').replaceChildren(); activeTemplate = -1;
  msgs.forEach((m, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'template'; b.setAttribute('aria-pressed', 'false');
    const st = document.createElement('strong'); st.textContent = lang === 'ar' ? `رسالة ${i + 1}` : `Message ${i + 1}`;
    const sp = document.createElement('span'); sp.textContent = m; b.append(st, sp);
    b.addEventListener('click', () => { $('message').value = m; activeTemplate = i; markTemplates(); invalidate(); updateMini(); });
    $('templates').append(b);
  });
}
function markTemplates() { [...$('templates').children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === activeTemplate))); }
function updateMini() {
  const s = t();
  txt('miniTo', $('to').value.trim() || s.toPH); txt('miniFrom', $('from').value.trim() || s.fromPH);
  txt('miniMessage', $('message').value.trim() || s.empty); txt('count', `${$('message').value.length} / 1600`);
}
function invalidate() { $('result').hidden = true; txt('copyStatus', ''); }

/* ---------------- encode / decode (same format as Lazord) ---------------- */
function data() {
  if (qrBusy || !$('giftForm').reportValidity()) return null;
  const d = { v: 1, l: lang, f: $('from').value.trim(), t: $('to').value.trim(), m: $('message').value.trim(), a: $('musicSelect').value, q: qrURLValue() || '', i: uploadedQR };
  if (!d.f || !d.t || !d.m) { for (const k of ['from', 'to', 'message']) if (!$(k).value.trim()) { $(k).focus(); break; } return null; }
  return d;
}
function encode(d) { const bytes = new TextEncoder().encode(JSON.stringify(d)); let bin = ''; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function decode(raw) {
  if (!raw || raw.length > 60000 || !/^[A-Za-z0-9_-]+$/.test(raw)) throw Error('bad link');
  const b = atob(raw.replace(/-/g, '+').replace(/_/g, '/'));
  const d = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(b, c => c.charCodeAt(0))));
  if (d.v !== 1 || !['ar', 'en'].includes(d.l) || !['f', 't', 'm'].every(k => typeof d[k] === 'string' && d[k].trim() && d[k].length <= (k === 'm' ? 1600 : 80))) throw Error('bad data');
  if (d.a && !track(d.a)) d.a = '';
  if (d.q) { try { const u = new URL(d.q); if (u.protocol !== 'https:' || !YT.includes(u.hostname.toLowerCase()) || d.q.length > 500) d.q = ''; } catch (e) { d.q = ''; } }
  return d;
}
function makeURL(d) { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('gift', encode(d)); return u.href; }

/* ---------------- gift view ---------------- */
function reveal(d, preview = false) {
  stopGiftMusic(); $('adminAudio').pause();
  isPreview = preview; giftData = d; setLanguage(d.l); revealed = false;
  $('admin').hidden = true; $('gift').hidden = false; $('returnStudio').hidden = !preview; $('invalid').hidden = true; $('giftFoot').hidden = false;
  const s = t();
  txt('returnStudio', s.back); txt('giftEyebrow', s.eyebrow); txt('giftTitle', s.giftTitle); txt('giftSubtitle', s.giftSubtitle);
  $('tap').innerHTML = `<span>${s.tap}</span>`; txt('dragHint', s.drag);
  txt('giftFromLabel', s.from); txt('giftToLabel', s.to); txt('giftFrom', d.f); txt('giftTo', d.t); txt('letter', d.m);
  $('giftSign').innerHTML = `${s.sign}<b>Flora</b>`; txt('replay', s.replay); txt('flipBtn', s.flip); txt('brandNote', s.brandNote); txt('igLabel', s.ig); txt('waLabel', s.waOrder);
  txt('vFrom', s.vFrom.replace('{f}', d.f)); txt('vSub', s.vSub); txt('enterGift', s.enter); txt('soundNote', d.a ? s.sound : '');
  setupBrandLinks();
  setGiftQR(d);
  if (stage) stage.setRecipient(d.t, d.l);
  resetGift(); showVideoIntro();
}
function setupBrandLinks() {
  const ig = (BRAND.instagram || '').replace(/^@/, '').trim(), wa = (BRAND.whatsapp || '').replace(/\D/g, '');
  $('igLink').hidden = !ig; $('waLink').hidden = !wa; $('brandLinks').hidden = !ig && !wa;
  if (ig) { $('igLink').href = 'https://www.instagram.com/' + encodeURIComponent(ig) + '/'; txt('igHandle', '@' + ig); }
  if (wa) { $('waLink').href = 'https://wa.me/' + wa; txt('waNumber', '+' + wa.replace(/^(\d{3})(\d{4})(\d+)/, '$1 $2 $3')); }
}
function showVideoIntro() {
  const v = $('reel'); $('vintro').hidden = false; $('vintro').classList.remove('leave'); $('topbar').style.visibility = 'hidden';
  try { v.currentTime = 0; } catch (e) {} const p = v.play(); if (p) p.catch(() => {});
}
function enterGift() {
  playGiftMusic(); $('vintro').classList.add('leave'); $('topbar').style.visibility = '';
  if (stage && stage.dropIn) stage.dropIn();
  setTimeout(() => { $('vintro').hidden = true; $('reel').pause(); }, 1150);
}
function resetGift() {
  stopGiftMusic(); $('closed').hidden = false; $('opened').hidden = true; $('tap').disabled = false; $('flip').classList.remove('flipped'); txt('flipBtn', t().flip);
  revealed = false; if (stage) stage.reset(); setMode('gift-closed'); scrollTo(0, 0);
}
function showLetter() {
  if (revealed) return; revealed = true;
  $('closed').hidden = true; $('opened').hidden = false; setMode('letter');
  requestAnimationFrame(() => drawFrame($('giftCard')));
  $('giftCard').focus({ preventScroll: true });
}
function openGift() {
  if ($('tap').disabled) return;
  $('tap').disabled = true; playGiftMusic();
  if (stage) stage.open(showLetter); else setTimeout(showLetter, 200);
}

/* ---------------- music & QR ---------------- */
const giftAudio = new Audio(); giftAudio.preload = 'none'; giftAudio.loop = true; giftAudio.volume = .75;
function track(id) { return musicTracks.find(x => x.id === id); }
function stopGiftMusic() { giftAudio.pause(); try { giftAudio.currentTime = 0; } catch (e) {} $('giftMusicToggle').hidden = true; txt('giftMusicStatus', ''); }
function updateMusicButton() {
  const p = giftAudio.paused, ar = lang === 'ar';
  $('giftMusicToggle').classList.toggle('paused', p);
  $('giftMusicToggle').innerHTML = `<span class="eq"><i></i><i></i><i></i></span>&nbsp; ${p ? (ar ? 'تشغيل الموسيقى' : 'Play music') : (ar ? 'إيقاف الموسيقى' : 'Pause music')}`;
}
function playGiftMusic() {
  const tr = track(giftData?.a); if (!tr) return;
  if (giftAudio.getAttribute('src') !== tr.audio) giftAudio.src = tr.audio;
  $('giftMusicToggle').hidden = false;
  giftAudio.play().then(() => { txt('giftMusicStatus', ''); updateMusicButton(); }).catch(() => { txt('giftMusicStatus', lang === 'ar' ? 'اضغطي تشغيل الموسيقى للاستماع' : 'Tap Play music to listen'); updateMusicButton(); });
  updateMusicButton();
}
function qrURLValue() { const x = $('qrURL').value.trim(); if (!x) return ''; try { const u = new URL(x); if (u.protocol !== 'https:' || !YT.includes(u.hostname.toLowerCase())) return null; return u.href; } catch (e) { return null; } }
function qrData(url) {
  const qr = new window.QRGen(-1, 1); qr.addData(url); qr.make();
  const count = qr.getModuleCount(), scale = 5, c = document.createElement('canvas'); c.width = c.height = (count + 8) * scale;
  const g = c.getContext('2d'); g.fillStyle = 'white'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#5c0610';
  for (let r = 0; r < count; r++) for (let col = 0; col < count; col++) if (qr.isDark(r, col)) g.fillRect((col + 4) * scale, (r + 4) * scale, scale, scale);
  return c.toDataURL('image/png');
}
function updateQRPreview() {
  const url = qrURLValue();
  $('qrURL').setCustomValidity(url === null ? (lang === 'ar' ? 'أضيفي رابط يوتيوب صحيحًا' : 'Enter a valid YouTube URL') : '');
  let image = uploadedQR; try { if (!image && url) image = qrData(url); } catch (e) {}
  $('qrPreview').hidden = !image; if (image) $('qrPreview').src = image; $('clearQR').hidden = !uploadedQR; invalidate();
}
function setupMusicUI() {
  const ar = lang === 'ar';
  $('musicSection').innerHTML = `<span>♫</span>${ar ? 'لمسة موسيقية للإهداء' : 'A musical touch'}`;
  txt('musicLabel', ar ? 'اختيار الموسيقى' : 'Select music');
  txt('musicHint', ar ? 'استمعي إلى المقاطع قبل الاختيار. الموسيقى تبدأ عند فتح الصندوق.' : 'Preview any track. Music begins when the gift box is opened.');
  txt('qrLabel', ar ? 'رابط يوتيوب للباركود (اختياري)' : 'YouTube link for QR code (optional)');
  txt('qrHint', ar ? 'يظهر الباركود أسفل الرسالة فقط إذا أضفتِ رابطًا أو صورة. وهو مستقل عن الموسيقى.' : 'The QR appears only if you add a link or image. It is independent of the music.');
  txt('qrUploadLabel', ar ? 'أو ارفعي صورة باركود جاهزة' : 'Or upload a QR image');
  txt('clearQR', ar ? 'حذف صورة الباركود' : 'Remove QR image');
  const old = $('musicSelect').value;
  $('musicSelect').replaceChildren(new Option(ar ? 'بدون موسيقى' : 'No music', ''), ...musicTracks.map(x => new Option((ar ? 'مقطع ' : 'Track ') + x.id + ' · ' + Math.floor(x.sec / 60) + ':' + String(x.sec % 60).padStart(2, '0'), x.id)));
  $('musicSelect').value = old; previewMusic(); updateQRPreview();
}
function previewMusic() {
  const tr = track($('musicSelect').value); $('adminAudio').pause(); $('adminAudio').hidden = !tr;
  if (tr) { $('adminAudio').src = tr.audio; $('adminAudio').load(); } else { $('adminAudio').removeAttribute('src'); $('adminAudio').load(); }
  invalidate();
}
function setGiftQR(d) {
  const url = typeof d.q === 'string' && d.q ? d.q : '';
  const valid = typeof d.i === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.i) && d.i.length <= 30000;
  let image = valid ? d.i : ''; if (!image && url) try { image = qrData(url); } catch (e) {}
  $('giftQR').hidden = !image && !url; if (image) $('giftQRImg').src = image; $('giftQRImg').hidden = !image;
  $('giftQRLink').hidden = !url; if (url) $('giftQRLink').href = url;
  txt('giftQRLink', lang === 'ar' ? 'استمعي إلى الإهداء ♡' : 'Listen to your dedication ♡');
  txt('giftQRText', url ? '' : (lang === 'ar' ? 'امسحي الرمز للاستماع' : 'Scan the code to listen'));
  $('giftQRImg').style.cursor = url ? 'pointer' : 'default';
  $('giftQRImg').onclick = url ? () => window.open(url, '_blank', 'noopener,noreferrer') : null;
}

/* ---------------- events ---------------- */
for (const b of document.querySelectorAll('[data-lang]')) b.addEventListener('click', () => showStudio(b.dataset.lang));
$('changeLang').addEventListener('click', () => { $('adminAudio').pause(); $('studio').hidden = true; $('language').hidden = false; setLanguage('ar'); setMode('intro'); scrollTo(0, 0); });
$('occasion').addEventListener('change', renderTemplates);
for (const k of ['from', 'to', 'message']) $(k).addEventListener('input', () => { if (k === 'message') { activeTemplate = -1; markTemplates(); } invalidate(); updateMini(); });
$('preview').addEventListener('click', () => { const d = data(); if (d) reveal(d, true); });
$('giftForm').addEventListener('submit', e => {
  e.preventDefault(); const d = data(); if (!d) return;
  const url = makeURL(d); $('link').value = url; $('openLink').href = url;
  $('whatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(t().share + '\n' + url);
  txt('resultHint', location.protocol === 'file:' ? t().local : t().resultHint);
  $('whatsapp').hidden = location.protocol === 'file:'; $('result').hidden = false;
  $('result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('copyLink').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('link').value); txt('copyStatus', t().copied); }
  catch (e) { $('link').focus(); $('link').select(); try { if (!document.execCommand('copy')) throw Error(); txt('copyStatus', t().copied); } catch (e2) { txt('copyStatus', t().copyFail); } }
});
$('tap').addEventListener('click', openGift);
$('enterGift').addEventListener('click', enterGift);
$('replay').addEventListener('click', resetGift);
$('flipBtn').addEventListener('click', () => { const f = $('flip').classList.toggle('flipped'); txt('flipBtn', f ? t().unflip : t().flip); });
$('returnStudio').addEventListener('click', () => {
  stopGiftMusic(); $('vintro').hidden = true; $('reel').pause(); $('topbar').style.visibility = ''; $('gift').hidden = true; $('admin').hidden = false; isPreview = false;
  setLanguage(lang); if (stage) stage.reset(); setMode('studio'); scrollTo(0, 0);
});
$('musicSelect').addEventListener('change', previewMusic);
$('qrURL').addEventListener('input', updateQRPreview);
$('clearQR').addEventListener('click', () => { uploadedQR = ''; $('qrFile').value = ''; txt('qrStatus', ''); updateQRPreview(); });
$('qrFile').addEventListener('change', async () => {
  const file = $('qrFile').files[0]; if (!file) return; qrBusy = true; uploadedQR = ''; invalidate();
  try {
    if (file.size > 10000000) throw Error();
    const image = new Image(), obj = URL.createObjectURL(file);
    try {
      await new Promise((ok, no) => { image.onload = ok; image.onerror = no; image.src = obj; });
      const c = document.createElement('canvas'), ratio = Math.min(1, 280 / Math.max(image.width, image.height));
      c.width = Math.round(image.width * ratio); c.height = Math.round(image.height * ratio);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(image, 0, 0, c.width, c.height);
      const im = ctx.getImageData(0, 0, c.width, c.height);
      for (let i = 0; i < im.data.length; i += 4) { const v = (im.data[i] + im.data[i + 1] + im.data[i + 2]) / 3 < 140 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; }
      ctx.putImageData(im, 0, 0); const out = c.toDataURL('image/png'); if (out.length > 30000) throw Error(); uploadedQR = out; txt('qrStatus', '');
    } finally { URL.revokeObjectURL(obj); }
  } catch (e) { $('qrFile').value = ''; txt('qrStatus', lang === 'ar' ? 'تعذر قراءة الصورة. اختاري صورة QR واضحة وصغيرة.' : 'Could not read the image. Choose a clear, small QR image.'); }
  finally { qrBusy = false; updateQRPreview(); }
});
$('giftMusicToggle').addEventListener('click', () => { if (giftAudio.paused) playGiftMusic(); else giftAudio.pause(); updateMusicButton(); });
giftAudio.addEventListener('pause', updateMusicButton); giftAudio.addEventListener('play', updateMusicButton);

/* ---------------- ambient motion ---------------- */
const floaters = [...document.querySelectorAll('#floaters svg')];
addEventListener('pointermove', e => {
  const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
  floaters.forEach(f => { const d = parseFloat(getComputedStyle(f).getPropertyValue('--d')) || .5; f.style.setProperty('--px', `${-x * 60 * d}px`); f.style.setProperty('--py', `${-y * 40 * d}px`); });
}, { passive: true });
// mini card 3D tilt
const mini = $('miniWrap');
mini.addEventListener('pointermove', e => { const r = mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; $('miniCard').style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg) translateZ(10px)`; });
mini.addEventListener('pointerleave', () => { $('miniCard').style.transform = ''; });
// marquee
{ const items = ['Flora Boutique', '<em>فلورا بوتيك</em>', 'Timeless elegance', '<em>أناقةٌ لا تُنسى</em>', 'Est. 2019', '<em>هديةٌ تليق بكِ</em>', 'The art of giving'];
  const html = items.map(i => `<span>${i}</span>`).join(''); $('marquee').innerHTML = html + html + html + html; }

/* ---------------- routing ---------------- */
function route() {
  stopGiftMusic();
  const params = new URLSearchParams(location.search), legacy = location.hash.startsWith('#gift=');
  if (params.has('gift') || legacy) {
    try { reveal(decode(params.has('gift') ? params.get('gift') : location.hash.slice(6))); }
    catch (e) { $('admin').hidden = true; $('gift').hidden = false; $('closed').hidden = true; $('opened').hidden = true; $('invalid').hidden = false; $('returnStudio').hidden = true; $('vintro').hidden = true; setMode('studio'); }
  } else { $('gift').hidden = true; $('admin').hidden = false; setMode('intro'); }
}

/* ---------------- boot ---------------- */
async function boot() {
  const minDelay = new Promise(r => setTimeout(r, 1500));
  try {
    const { createScene } = await import('./scene.js');
    stage = await createScene($('stage'), { onTap: openGift });
  } catch (e) {
    console.warn('3D unavailable, using flat mode', e);
    body.classList.add('no-webgl'); $('stage').hidden = true; stage = null;
  }
  route();
  await minDelay; $('loader').classList.add('done');
}
addEventListener('hashchange', route);
boot();
