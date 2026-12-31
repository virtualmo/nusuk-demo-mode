// Demo Mode – Hide My Details
// Finds personal details on the page by itself and swaps them for dummy text.
// Everything stays in this browser (chrome.storage.local). Nothing is sent anywhere.
(() => {
  if (window.__demoModeLoaded) return;
  window.__demoModeLoaded = true;
  document.documentElement.setAttribute('data-demo-mode', chrome.runtime.getManifest().version);

  // Hide the page until the first clean-up, so nothing flashes on screen.
  const cloak = document.createElement('style');
  cloak.textContent = 'html{visibility:hidden!important}';
  (document.head || document.documentElement).appendChild(cloak);
  const uncloak = () => cloak.remove();
  setTimeout(uncloak, 3000);

  // ---------- what counts as a personal detail ----------
  const LABELS = [
    ['name', /^(full\s*name|first\s*name|given\s*names?|last\s*name|surname|family\s*name|middle\s*name|second\s*name|third\s*name|fourth\s*name|pilgrim(\s*'?s)?\s*name|traveller\s*name|traveler\s*name|passenger\s*name|name\s*\(.*passport.*\)|name\s*in\s*english|name\s*in\s*arabic|الاسم(\s*الكامل)?|الاسم\s*الأول|اسم\s*العائلة|اسم\s*الأب|اسم\s*الجد)$/i],
    ['passport', /^(passport\s*(no\.?|number|#)?|document\s*(no\.?|number)|national\s*id(\s*(no\.?|number))?|id\s*(no\.?|number)|iqama(\s*(no\.?|number))?|visa\s*(no\.?|number)|رقم\s*الجواز|رقم\s*جواز\s*السفر|رقم\s*الهوية|رقم\s*الإقامة)$/i],
    ['date', /^(date\s*of\s*birth|birth\s*date|dob|passport\s*expiry(\s*date)?|expiry\s*date|expiration\s*date|date\s*of\s*expiry|issue\s*date|date\s*of\s*issue|passport\s*issue\s*date|تاريخ\s*الميلاد|تاريخ\s*الانتهاء|تاريخ\s*الإصدار)$/i],
    ['iban', /^(iban(\s*(no\.?|number))?|bank\s*account(\s*(no\.?|number))?|account\s*number|رقم\s*الآيبان|الآيبان|رقم\s*الحساب)$/i],
    ['phone', /^(mobile(\s*(no\.?|number))?|phone(\s*(no\.?|number))?|telephone|contact\s*number|رقم\s*الجوال|الجوال|رقم\s*الهاتف)$/i],
    ['email', /^(e-?mail(\s*address)?|البريد\s*الإلكتروني)$/i],
  ];
  const cleanLabel = (s) => s.replace(/[\s*:：]+$/g, '').replace(/^\s+/, '').replace(/\s+/g, ' ');
  const labelType = (s) => { if (!s || s.length > 40) return null; const t = cleanLabel(s); for (const [ty, re] of LABELS) if (re.test(t)) return ty; return null; };

  const looksLike = {
    name: (v) => v.length >= 2 && v.length <= 80 && /^[\p{L}][\p{L}\s.'’\-]*$/u.test(v) && v.split(/\s+/).length <= 8,
    passport: (v) => /^[A-Z0-9\-]{5,20}$/i.test(v.replace(/\s/g, '')) && /\d/.test(v),
    date: (v) => v.length <= 30 && !!parseDate(v),
    iban: (v) => /^[A-Z]{2}\d{2}[A-Z0-9\s]{10,40}$/i.test(v) || /^\d[\d\s]{7,30}$/.test(v),
    phone: (v) => /^\+?[\d\s\-()]{7,20}$/.test(v),
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
    text: (v) => v.length >= 3 && v.length <= 80,
  };

  // ---------- turn details into find/replace rules ----------
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const loose = (s) => s.replace(/[\s\-/.]/g, '').split('').map(esc).join('[\\s\\-/.]*');
  const keepCase = (orig, rep) => (orig === orig.toUpperCase() && /\p{L}/u.test(orig) ? rep.toUpperCase() : rep);
  const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const MONTHS_LONG = ['january','february','march','april','may','june','july','august','september','october','november','december'];

  function parseDate(v) {
    let m, y, mo, d;
    const t = v.trim().toLowerCase();
    if ((m = t.match(/^(\d{4})[\-/.](\d{1,2})[\-/.](\d{1,2})/))) [y, mo, d] = [+m[1], +m[2], +m[3]];
    else if ((m = t.match(/^(\d{1,2})[\-/.\s](\d{1,2})[\-/.\s](\d{4})/))) [d, mo, y] = [+m[1], +m[2], +m[3]];
    else if ((m = t.match(/^(\d{1,2})[\s\-]*([a-z]{3,9})[\s\-,]*(\d{4})/))) { d = +m[1]; mo = MONTHS.indexOf(m[2].slice(0, 3)) + 1; y = +m[3]; }
    else if ((m = t.match(/^([a-z]{3,9})\s*(\d{1,2}),?\s*(\d{4})/))) { mo = MONTHS.indexOf(m[1].slice(0, 3)) + 1; d = +m[2]; y = +m[3]; }
    if (!y || !mo || mo > 12 || !d || d > 31) return null;
    return { y, mo, d };
  }
  function dateRegexes({ y, mo, d }) {
    const D = `0?${d}`, M = `0?${mo}`, sep = '[\\s\\-/.,]*';
    const mon = `(?:${MONTHS[mo - 1]}|${MONTHS_LONG[mo - 1]})`;
    return [`${D}${sep}${mon}${sep}${y}`, `${mon}${sep}${D}${sep}${y}`, `${D}${sep}${M}${sep}${y}`, `${M}${sep}${D}${sep}${y}`, `${y}${sep}${M}${sep}${D}`]
      .map((p) => new RegExp(`(?<!\\d)${p}(?!\\d)`, 'gi'));
  }

  // Always-on patterns, no setup needed.
  const PATTERNS = [
    [/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,4})?\b/g, 'SA00 0000 0000 0000 0000 0000'], // IBAN
    [/[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}/gi, 'pilgrim@example.com'],
    [/\+\d[\d\s\-()]{8,}\d/g, '+00 0000 000000'],
  ];

  let RULES = [];
  function buildRules(learned, extra) {
    const rules = [];
    const names = [], words = new Set(), firsts = new Set();
    for (const { type, value } of learned) {
      if (type !== 'name') continue;
      const ws = value.split(/[\s\-]+/).filter(Boolean);
      if (ws.length > 1) { names.push(value); firsts.add(ws[0].toLowerCase()); }
      for (const w of ws) if (w.length >= 3) words.add(w);
    }
    // full names first, longest first, then single name words
    names.sort((a, b) => b.length - a.length);
    for (const n of names) rules.push([new RegExp(`(?<![\\p{L}])${n.split(/\s+/).map(esc).join('[\\s,]+')}(?![\\p{L}])`, 'giu'), (m) => keepCase(m, /[\u0600-\u06FF]/.test(m) ? 'اسم الحاج' : 'Demo Pilgrim')]);
    for (const w of [...words].sort((a, b) => b.length - a.length)) rules.push([new RegExp(`(?<![\\p{L}])${esc(w)}(?![\\p{L}])`, 'giu'), (m) => keepCase(m, /[\u0600-\u06FF]/.test(m) ? 'الحاج' : (firsts.has(w.toLowerCase()) ? 'Demo' : 'Pilgrim'))]);
    for (const { type, value } of learned) {
      if (type === 'passport') rules.push([new RegExp(`(?<![A-Z0-9])${loose(value)}(?![A-Z0-9])`, 'gi'), 'X0000000']);
      else if (type === 'date') { const p = parseDate(value); if (p) for (const re of dateRegexes(p)) rules.push([re, '01 Jan 1990']); else rules.push([new RegExp(esc(value), 'gi'), '01 Jan 1990']); }
      else if (type === 'iban') rules.push([new RegExp(loose(value), 'gi'), 'SA00 0000 0000 0000 0000 0000']);
      else if (type === 'phone') rules.push([new RegExp(loose(value.replace(/^\+/, '')), 'g'), '000 000 0000']);
      else if (type === 'email') rules.push([new RegExp(esc(value), 'gi'), 'pilgrim@example.com']);
      else if (type === 'text') rules.push([new RegExp(`(?<![\\p{L}\\d])${value.split(/\s+/).map(esc).join('\\s+')}(?![\\p{L}\\d])`, 'giu'), '•••••']);
    }
    for (const v of extra) rules.push([new RegExp(loose(v).replace(/\[\\s\\-\/\.\]\*/g, '[\\s\\-/.]*'), 'gi'), '•••••']);
    RULES = rules.concat(PATTERNS);
  }
  // Each rule swaps its matches for a marker first, so one rule's dummy text is never changed again by another rule.
  function fix(s) {
    let t = s; const out = [];
    for (const [re, rep] of RULES) {
      re.lastIndex = 0;
      t = t.replace(re, (...a) => { out.push(typeof rep === 'function' ? rep(a[0]) : rep); return '\uE000' + (out.length - 1) + '\uE001'; });
    }
    if (!out.length) return t;
    t = t.replace(/\uE000(\d+)\uE001/g, (_, i) => out[+i]);
    // first + last name side by side: show one "Demo Pilgrim", not two
    return t.replace(/(?:Demo Pilgrim|Demo|Pilgrim)(?:[\s,/]+(?:Demo Pilgrim|Demo|Pilgrim))+/gi, (m) => keepCase(m, 'Demo Pilgrim'));
  }

  // ---------- learning: read values that sit next to a known label ----------
  let learned = [], extra = [], pending = [];
  const DUMMY = /(pilgrim|\bdemo\b|اسم الحاج|الحاج|X0000000|01 Jan 1990|SA00 0000|example\.com|•••)/i;
  const known = (type, value) => learned.some((l) => l.type === type && l.value.toLowerCase() === value.toLowerCase());
  function learn(type, raw) {
    if (!raw) return false;
    let v = raw.replace(/\s+/g, ' ').trim();
    if (!v || !looksLike[type] || !looksLike[type](v)) return false;
    if (type === 'name' && /^(mr|mrs|ms|male|female|select|choose|enter|required|n\/a|-)$/i.test(v)) return false;
    if (DUMMY.test(v) || labelType(v)) return false; // our own dummy text, or a label
    if (known(type, v) || pending.some((p) => p.type === type && p.value === v)) return false;
    pending.push({ type, value: v });
    return true;
  }
  const ownText = (el) => { let s = ''; for (const c of el.childNodes) if (c.nodeType === 3) s += c.nodeValue; return s.trim(); };
  const fieldValue = (el) => (el.tagName === 'SELECT' ? (el.selectedOptions[0] && el.selectedOptions[0].text) : el.value);

  function valueNear(labelEl) {
    // 1) <label for=...>
    if (labelEl.tagName === 'LABEL') {
      const f = labelEl.control || labelEl.querySelector('input,select,textarea');
      if (f) return fieldValue(f);
    }
    // 2) the field drawn right under (or right beside) the label on screen
    const lr = labelEl.getBoundingClientRect();
    if (lr.width) {
      let area = labelEl.parentElement;
      for (let i = 0; i < 3 && area && area.parentElement; i++) area = area.parentElement;
      let best = null, bestD = 1e9;
      for (const f of (area || document).querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea')) {
        const r = f.getBoundingClientRect(); if (!r.width) continue;
        const below = r.top >= lr.top + lr.height / 2 && r.top - lr.bottom < 60 && r.left < lr.right && r.right > lr.left && Math.abs(r.left - lr.left) < 40;
        const beside = Math.abs((r.top + r.bottom) / 2 - (lr.top + lr.bottom) / 2) < 12 && r.left >= lr.right - 2 && r.left - lr.right < 300;
        if (!below && !beside) continue;
        const d = Math.abs(r.top - lr.bottom) + Math.abs(r.left - lr.left) / 4;
        if (d < bestD) { bestD = d; best = f; }
      }
      if (best) return fieldValue(best);
    }
    // 3) a field or value in the same small container
    let box = labelEl.parentElement;
    for (let i = 0; i < 3 && box; i++, box = box.parentElement) {
      const f = box.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea');
      if (f && box.querySelectorAll('input,select,textarea').length === 1) return fieldValue(f);
      const texts = [...box.querySelectorAll('*')].filter((e) => e !== labelEl && !labelEl.contains(e) && !e.contains(labelEl) && e.children.length === 0 && e.textContent.trim());
      if (texts.length === 1) return texts[0].textContent;
      if (texts.length > 1) break;
    }
    // 4) next sibling element (dt/dd, label + span)
    const sib = labelEl.nextElementSibling;
    if (sib) {
      const f = sib.matches('input,select,textarea') ? sib : (sib.querySelectorAll('input,select,textarea').length === 1 ? sib.querySelector('input,select,textarea') : null);
      if (f) return fieldValue(f);
      if (sib.textContent.trim().length < 80) return sib.textContent;
    }
    return null;
  }


  // ---------- values hidden only where they sit next to their label (a country is not secret on its own) ----------
  const SPOT_LABELS = /^((passport\s*)?nationality|(passport\s*)?issuing\s*country|country\s*of\s*issue|issue\s*place|place\s*of\s*issue|country\s*of\s*residence|residence\s*country|birthplace|place\s*of\s*birth|الجنسية|بلد\s*الإصدار|مكان\s*الميلاد)$/i;
  function hideSpot(labelEl) {
    const fields = [];
    const lr = labelEl.getBoundingClientRect();
    // field under or beside the label
    let area = labelEl.parentElement; for (let i = 0; i < 3 && area && area.parentElement; i++) area = area.parentElement;
    for (const f of (area || document).querySelectorAll('input:not([type=hidden]),select,textarea')) {
      const r = f.getBoundingClientRect(); if (!r.width || !lr.width) continue;
      if ((r.top >= lr.top + lr.height / 2 && r.top - lr.bottom < 60 && Math.abs(r.left - lr.left) < 40) || (Math.abs((r.top + r.bottom) / 2 - (lr.top + lr.bottom) / 2) < 12 && r.left >= lr.right - 2 && r.left - lr.right < 300)) fields.push(f);
    }
    if (fields.length) { const f = fields[0]; blur(f); f.dataset.demoSpot = '1'; return; }
    // text value: the next element after the label (or after the label's wrapper)
    let v = labelEl.nextElementSibling;
    if (!v && labelEl.parentElement && labelEl.parentElement.children.length === 1) v = labelEl.parentElement.nextElementSibling;
    if (!v || v.textContent.trim().length > 40 || v.querySelector('input,select,textarea,button,a')) return;
    const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT); let n, first = true;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) { if (n.nodeValue !== (first ? 'Hidden' : '')) n.nodeValue = first ? 'Hidden' : ''; first = false; }
  }

  function learnFrom(root) {
    const els = root.querySelectorAll ? root.querySelectorAll('label,th,dt,td,span,div,p,strong,b,small,h4,h5,h6,li') : [];
    for (const el of els) {
      const own = ownText(el) || (el.children.length === 0 ? el.textContent.trim() : '');
      if (own && own.length < 40 && SPOT_LABELS.test(cleanLabel(own))) { hideSpot(el); continue; }
      const type = labelType(own);
      if (!type) continue;
      if (el.tagName === 'TH') { // a column of a table, e.g. the pilgrims table
        const table = el.closest('table'); const idx = [...el.parentElement.children].indexOf(el);
        if (table) for (const row of table.querySelectorAll('tbody tr')) { const c = row.children[idx]; if (c) learn(type, c.textContent); }
        continue;
      }
      learn(type, valueNear(el));
    }
    // fields described by aria-label / placeholder / name attributes
    const fields = root.querySelectorAll ? root.querySelectorAll('input,select,textarea') : [];
    for (const f of fields) {
      const type = labelType(f.getAttribute('aria-label') || '') || labelType(f.getAttribute('placeholder') || '') || labelType((f.getAttribute('name') || f.id || '').replace(/[_\-]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'));
      if (type) learn(type, fieldValue(f));
    }
  }


  // blur a field; !important so the site's own styles can't undo it
  function blur(el) { if (el.style.getPropertyValue('filter') !== 'blur(6px)') el.style.setProperty('filter', 'blur(6px)', 'important'); }

  // ---------- dates split into Day / Month / Year boxes ----------
  const leafText = (e) => (e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text : '') : (e.tagName === 'INPUT' ? e.value : e.textContent)).trim().toLowerCase();
  function hideSplitDates(root) {
    const dates = learned.filter((l) => l.type === 'date').map((l) => parseDate(l.value)).filter(Boolean);
    if (!dates.length || !root.querySelectorAll) return;
    const cands = [...root.querySelectorAll('select,input,span,div,p,b,strong,li,button')].filter((e) => e.tagName === 'SELECT' || e.tagName === 'INPUT' || e.children.length === 0);
    for (const { y, mo, d } of dates) {
      const isY = (t) => t === String(y);
      const isM = (t) => t === String(mo) || t === String(mo).padStart(2, '0') || t === MONTHS[mo - 1] || t === MONTHS_LONG[mo - 1];
      const isD = (t) => t === String(d) || t === String(d).padStart(2, '0');
      for (const ye of cands) {
        if (!isY(leafText(ye))) continue;
        // climb until the same box group also holds the day and the month
        let box = ye.parentElement;
        for (let i = 0; i < 6 && box; i++, box = box.parentElement) {
          const inBox = cands.filter((e) => box.contains(e));
          const dEl = inBox.find((e) => isD(leafText(e))), mEl = inBox.find((e) => isM(leafText(e)));
          if (dEl && mEl) {
            for (const [el, rep] of [[dEl, '01'], [mEl, 'January'], [ye, '1990']]) {
              if (el.tagName === 'SELECT' || el.tagName === 'INPUT') { blur(el); el.dataset.demoDate = '1'; }
              else if (el.textContent !== rep) el.textContent = rep;
            }
            break;
          }
        }
      }
    }
  }

  // ---------- replacing ----------
  const seenRoots = new WeakSet();
  function scrubText(n) { const v = n.nodeValue; if (v && v.trim()) { const f = fix(v); if (f !== v) n.nodeValue = f; } }
  function scrub(root) {
    if (!root) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { const p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE')) continue; scrubText(n); }
    const els = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (const el of els) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') {
        // never change form values (they may be submitted); blur fields that hold personal details instead
        const v = fieldValue(el) || '';
        const hit = v && fix(v) !== v;
        if (hit) { blur(el); el.dataset.demoBlur = '1'; }
        else if (el.dataset.demoBlur && !el.dataset.demoSpot && !el.dataset.demoDate) { el.style.removeProperty('filter'); delete el.dataset.demoBlur; }
      }
      for (const a of ['title', 'aria-label', 'placeholder', 'alt']) { const v = el.getAttribute(a); if (v) { const f = fix(v); if (f !== v) el.setAttribute(a, f); } }
      // chrome.dom.openOrClosedShadowRoot throws on SVG icons, so only ask HTML elements, and never let it stop the scan
      let sr = null;
      if (el instanceof HTMLElement) { try { sr = (chrome.dom && chrome.dom.openOrClosedShadowRoot) ? chrome.dom.openOrClosedShadowRoot(el) : el.shadowRoot; } catch (e) { sr = el.shadowRoot; } }
      if (sr) { if (!seenRoots.has(sr)) { seenRoots.add(sr); observe(sr); } learnFrom(sr); scrub(sr); }
    }
    if (document.title) { const f = fix(document.title); if (f !== document.title) document.title = f; }
  }

  // Saves are queued, and always merge what is stored, what this frame knows and what it just found,
  // so two frames (Nusuk and the Almosafer frame) saving at once never drop each other's details.
  const union = (...lists) => { const out = []; for (const l of lists) for (const x of l || []) if (!out.some((o) => o.type === x.type && o.value.toLowerCase() === x.value.toLowerCase())) out.push(x); return out; };
  let saving = Promise.resolve();
  function saveLearned() {
    saving = saving.then(async () => {
      if (!pending.length) return;
      const batch = pending; pending = [];
      const { learned: cur = [] } = await chrome.storage.local.get('learned');
      learned = union(cur, learned, batch); buildRules(learned, extra);
      await chrome.storage.local.set({ learned });
    });
    return saving;
  }

  function pass() { try { passInner(); } catch (e) { console.debug('Demo Mode:', e); } }
  function passInner() {
    const root = document.body || document.documentElement;
    if (NUSUK) { nusukHeader(document); if (/^\/profile\/[0-9a-f\-]{36}$/i.test(location.pathname)) { nusukProfile(document); nusukHideProfile(document); } else nusukHidePhotos(document); }
    learnFrom(root);
    if (pending.length) { learned = union(learned, pending); buildRules(learned, extra); saveLearned(); }
    scrub(root);
    try { hideSplitDates(root); } catch (e) { /* keep going */ }
  }

  let queued = false;
  const soon = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; pass(); }); };
  function observe(target) {
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') scrubText(m.target);
        else for (const a of m.addedNodes) { if (a.nodeType === 3) scrubText(a); else if (a.nodeType === 1) scrub(a); }
      }
      soon();
    }).observe(target, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['value', 'title', 'aria-label', 'placeholder', 'alt'] });
  }


  // ---------- Nusuk: read your details straight from your own Nusuk profile ----------
  // On hajj.nusuk.sa the logged-in name sits in the header menu (#user-profile-menu), and the
  // My Profile page lists every detail as "label | read-only field". We read both, so the details
  // are known before the page is shown, on every Nusuk page, without you visiting the profile first.
  const NUSUK = /(^|\.)nusuk\.sa$/i.test(location.hostname) && window.top === window;
  const NUSUK_FIELDS = [
    ['name', /^(first|second\/father|third|last) name \((english|arabic)\)$/i],
    ['name', /^(emergency contact full name|relative full name)$/i],
    ['date', /^(date of birth|date of issuance|passport expiry date|residence id (issue|expiry) date)$/i],
    ['passport', /^(passport number|residence id number)$/i],
    ['email', /^email address$/i],
    ['phone', /^(mobile contact number|saudi mobile number|emergency contact number|work contact number)$/i],
    ['text', /^(home address|street address|postal code\/zip code|birthplace|current employer|previous employer)$/i],
  ];
  function nusukHeader(doc) {
    const el = doc.querySelector('#user-profile-menu');
    if (el) learn('name', el.textContent.replace(/\(.*?\)/g, ''));
    // My Family: each member's name is a label, e.g. "NAME (Me)"
    for (const l of doc.querySelectorAll('.d-flex.align-items-center > label.m-0')) learn('name', l.textContent.replace(/\(.*?\)/g, ''));
    // Digital Wallet card (dashboard, Flight Details): your refund IBAN
    for (const e of doc.querySelectorAll('.cb-iban')) learn('iban', e.textContent);
  }
  function nusukProfile(doc) {
    const parts = { english: [], arabic: [] };
    for (const lab of doc.querySelectorAll('.row > .col-md-6')) {
      const t = lab.textContent.trim().replace(/\s+/g, ' ');
      if (!t || t.length > 40 || lab.querySelector('input')) continue;
      const sib = lab.nextElementSibling; const f = sib && sib.querySelector('input,select,textarea');
      if (!f || !f.value) continue;
      for (const [type, re] of NUSUK_FIELDS) if (re.test(t)) {
        learn(type, f.value);
        const m = t.match(/name \((english|arabic)\)$/i); if (m && !/emergency|relative/i.test(t)) parts[m[1].toLowerCase()].push(f.value.trim());
      }
    }
    for (const k of ['english', 'arabic']) if (parts[k].length > 1) learn('name', parts[k].join(' '));
  }
  // On My Profile every answer is personal, so blur them all (labels stay readable), and the personal photo.
  function nusukHideProfile(doc) {
    for (const row of doc.querySelectorAll('.row')) {
      // rows of "label | answer" pairs: every second column is an answer
      const c = [...row.children];
      if (!c.length || c.length % 2 || !c.every((e) => e.classList.contains('col-md-6'))) continue;
      for (let i = 1; i < c.length; i += 2) {
        if (c[i - 1].querySelector('input,select,textarea')) continue;
        const f = c[i].querySelector('input,select,textarea') || c[i];
        blur(f); f.dataset.demoSpot = '1';
      }
    }
    nusukHidePhotos(doc);
  }
  function nusukHidePhotos(doc) {
    for (const img of doc.querySelectorAll('.personal-photo img, img.personal-photo')) {
      if (img.style.getPropertyValue('filter') !== 'blur(18px)') img.style.setProperty('filter', 'blur(18px)', 'important');
    }
  }
  async function nusukFetch() {
    const { nusukAt = 0 } = await chrome.storage.local.get('nusukAt');
    if (Date.now() - nusukAt < 30 * 60 * 1000) return; // at most every 30 minutes
    const menu = document.querySelector('#user-profile-menu');
    const box = menu && (menu.closest('.dropdown') || menu.parentElement);
    const prof = box && [...box.querySelectorAll('a[href^="/profile/"]')].find((a) => /^\/profile\/[0-9a-f\-]{36}$/i.test(a.getAttribute('href')));
    if (!prof) return;
    await chrome.storage.local.set({ nusukAt: Date.now() });
    for (const [url, read] of [[prof.getAttribute('href'), nusukProfile], ['/profile/myfamily/members', nusukHeader], ['/applicant/flight-details', nusukHeader]]) {
      try {
        const r = await fetch(url, { credentials: 'same-origin' });
        if (!r.ok) continue;
        read(new DOMParser().parseFromString(await r.text(), 'text/html'));
      } catch (e) { /* offline or signed out: skip */ }
    }
    pass();
  }

  chrome.storage.local.get(['on', 'learned', 'extra'], (s) => {
    if (s.on === false) { uncloak(); return; }
    learned = s.learned || []; extra = s.extra || [];
    buildRules(learned, extra);
    const start = () => {
      pass(); uncloak();
      if (NUSUK) nusukFetch();
      observe(document.documentElement);
      setInterval(pass, 700);
      document.addEventListener('input', soon, true);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    chrome.storage.onChanged.addListener((c) => {
      if (c.learned) { const nv = c.learned.newValue || []; learned = nv.length ? union(nv, learned) : []; buildRules(learned, extra); pass(); }
      if (c.extra) { extra = c.extra.newValue || []; buildRules(learned, extra); pass(); }
    });
  });
})();
