/* RSVP reader for Claude's replies - version 3 (batch 3).
   Usage inside a Claude inline widget:
     <div id="rsvp"></div>
     <script type="text/plain" id="rsvp-text">...the reply in Markdown...</script>
     <script src="https://cdn.jsdelivr.net/gh/markh502-sys/rspv-reader@v3.0.0/reader.js"></script>
   Optional: <div id="rsvp" data-open="1"> opens the reader straight away (no button). */
(function () {
  var root = document.getElementById('rsvp');
  var src = document.getElementById('rsvp-text');
  if (!root || !src) return;
  var RAW = src.textContent.replace(/^\n+|\s+$/g, '');

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }
  function clean(s) {
    return s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  }

  /* ---------- parse Markdown into blocks ---------- */
  var B = [], h2 = 'At a glance', h3 = '', L = RAW.split('\n'), k = 0;
  while (k < L.length) {
    var l = L[k].trim(); k++;
    if (/^```|^~~~/.test(l)) {
      var fence = l.slice(0, 3), r = [];
      while (k < L.length && L[k].trim().indexOf(fence) !== 0) r.push(L[k++]);
      k++;
      B.push({ t: 'blk', s: r.join('\n'), h2: h2, h3: h3 });
      continue;
    }
    if (!l) continue;
    if (l[0] === '|') {
      var rows = [l];
      while (k < L.length && L[k].trim()[0] === '|') rows.push(L[k++].trim());
      rows = rows.filter(function (x) { return !/^\|[\s:|-]+\|$/.test(x); })
        .map(function (x) { return x.replace(/^\||\|$/g, '').split('|').map(function (c) { return clean(c.trim()); }); });
      B.push({ t: 'tbl', rows: rows, h2: h2, h3: h3 });
      continue;
    }
    var img = l.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (img) { B.push({ t: 'img', s: img[1] || 'Image', url: img[2], h2: h2, h3: h3 }); continue; }
    var m = l.match(/^(#+)\s+(.*)/);
    if (m) {
      if (m[1].length <= 2) { h2 = clean(m[2]); h3 = ''; } else h3 = clean(m[2]);
      B.push({ t: 'h', s: clean(m[2]), h2: h2, h3: h3 });
      continue;
    }
    var li = /^(-|\*|\d+\.)\s/.test(l);
    B.push({ t: li ? 'li' : 'p', s: clean(l.replace(/^>\s?/, '')), h2: h2, h3: h3, ask: /Mark's/.test(h3) });
  }

  /* ---------- build the reader ---------- */
  var box = el('div', 'padding:.5rem 0');
  var openBtn = el('button', 'display:inline-flex;align-items:center;gap:8px');
  openBtn.innerHTML = '<i class="ti ti-player-play" aria-hidden="true" style="font-size:18px"></i>';
  openBtn.appendChild(document.createTextNode('Read this reply'));
  var panel = el('div', 'display:none;margin-top:10px');

  var top = el('div', 'display:flex;gap:8px;align-items:center;margin-bottom:8px');
  var jump = el('select', 'flex:1;min-width:0');
  var mode = el('button', '', 'Just the asks');
  top.appendChild(jump); top.appendChild(mode);
  var sec = el('div', 'font-size:13px;color:var(--text-secondary);min-height:20px', 'Ready');
  var stage = el('div', 'background:var(--bg-neutral);border-radius:12px;min-height:110px;margin:8px 0 10px;display:flex;align-items:center;justify-content:center;position:relative');
  var mid = el('div', 'position:absolute;left:50%;top:14px;bottom:14px;border-left:.5px solid var(--border-strong)');
  var wr = el('div', 'display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);width:100%;font-size:30px;line-height:1.2');
  var wa = el('span', 'text-align:right;white-space:pre'), wb = el('span', 'color:var(--text-danger)'), wc = el('span', 'white-space:pre');
  wr.appendChild(wa); wr.appendChild(wb); wr.appendChild(wc);
  var hd = el('div', 'display:none;font-size:18px;font-weight:500;text-align:center;padding:12px 16px;white-space:pre-wrap');
  var tb = el('div', 'display:none;width:100%;max-height:320px;overflow:auto;padding:10px 12px;font-size:13px;line-height:1.5;white-space:pre-wrap');
  stage.appendChild(mid); stage.appendChild(wr); stage.appendChild(hd); stage.appendChild(tb);
  var bar = el('div', 'height:4px;background:var(--bg-neutral);border-radius:2px;overflow:hidden;margin-bottom:8px');
  var pg = el('div', 'height:4px;width:0;background:var(--text-secondary)');
  bar.appendChild(pg);
  var nt = el('div', 'font-size:13px;color:var(--text-warning);min-height:20px;margin-bottom:8px');
  var ctr = el('div', 'display:flex;gap:8px;margin-bottom:12px');
  var bk = el('button'); bk.setAttribute('aria-label', 'Back one sentence'); bk.innerHTML = '<i class="ti ti-player-skip-back" aria-hidden="true"></i>';
  var pl = el('button', 'flex:1'); var pi = el('i'); pi.className = 'ti ti-player-play'; pi.setAttribute('aria-hidden', 'true');
  var plb = el('span', '', 'Play'); pl.appendChild(pi); pl.appendChild(document.createTextNode(' ')); pl.appendChild(plb);
  var rs = el('button'); rs.setAttribute('aria-label', 'Start again'); rs.innerHTML = '<i class="ti ti-refresh" aria-hidden="true"></i>';
  ctr.appendChild(bk); ctr.appendChild(pl); ctr.appendChild(rs);
  var spd = el('div', 'display:flex;align-items:center;gap:12px');
  var spl = el('label', 'font-size:13px;color:var(--text-secondary)', 'Speed');
  var sp = el('input', 'flex:1'); sp.type = 'range'; sp.min = 200; sp.max = 700; sp.step = 25; sp.value = 350;
  var so = el('span', 'font-size:13px;min-width:64px;text-align:right', '350 wpm');
  spd.appendChild(spl); spd.appendChild(sp); spd.appendChild(so);
  [top, sec, stage, bar, nt, ctr, spd].forEach(function (x) { panel.appendChild(x); });
  box.appendChild(openBtn); box.appendChild(panel);
  root.appendChild(box);

  /* ---------- playback ---------- */
  var T = [], i = 0, tm = null, on = false, wpm = 350, asks = false;
  function build() {
    T = [];
    B.forEach(function (b) {
      if (asks && !(b.h2 === 'At a glance' || /^3\./.test(b.h2))) return;
      if (b.t === 'h') { T.push({ w: b.s, big: 'h', sec: b.h2 }); return; }
      if (b.t === 'tbl' || b.t === 'blk' || b.t === 'img') {
        T.push({ big: b.t, b: b, sec: (b.h3 || b.h2) + (b.t === 'tbl' ? ' - table' : b.t === 'img' ? ' - picture' : ' - to copy') });
        return;
      }
      var w = b.s.split(/\s+/);
      w.forEach(function (x, j) { T.push({ w: x, sec: b.h3 || b.h2, li: b.t === 'li' && j === 0, ask: b.ask }); });
    });
    var last = -1;
    T.forEach(function (t, j) { if (t.ask) last = j; });
    T.forEach(function (t, j) { t.stop = j === last; });
    T.push({ w: 'END OF MESSAGE', big: 'end', sec: 'Finished' });
    jump.innerHTML = '';
    T.forEach(function (t, j) {
      if (t.big === 'h') { var o = el('option', '', t.w); o.value = j; jump.appendChild(o); }
    });
    i = 0; show(T[0]);
  }
  function orp(n) { return n <= 1 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : n <= 13 ? 3 : 4; }
  function view(v) {
    wr.style.display = v === 'w' ? 'grid' : 'none';
    mid.style.display = v === 'w' ? 'block' : 'none';
    hd.style.display = v === 'h' ? 'block' : 'none';
    tb.style.display = v === 't' ? 'block' : 'none';
  }
  function show(t) {
    if (!t) return;
    sec.textContent = t.sec;
    pg.style.width = Math.round(i / T.length * 100) + '%';
    if (t.big === 'tbl') {
      view('t');
      var table = el('table', 'border-collapse:collapse;font-size:12px;min-width:100%');
      t.b.rows.forEach(function (r, n) {
        var tr = el('tr');
        r.forEach(function (c) {
          tr.appendChild(el(n ? 'td' : 'th', 'border-bottom:.5px solid var(--border);padding:4px 6px;text-align:left;vertical-align:top;min-width:90px;font-weight:' + (n ? '400' : '500'), c));
        });
        table.appendChild(tr);
      });
      tb.innerHTML = ''; tb.appendChild(table);
    } else if (t.big === 'blk') {
      view('t'); tb.textContent = t.b.s;
    } else if (t.big === 'img') {
      view('t'); tb.innerHTML = '';
      var im = el('img', 'max-width:100%;border-radius:8px;display:block;margin-bottom:6px'); im.alt = t.b.s; im.src = t.b.url;
      im.onerror = function () { im.remove(); };
      tb.appendChild(im); tb.appendChild(el('div', 'color:var(--text-secondary)', 'Picture: ' + t.b.s));
    } else if (t.big) {
      view('h'); hd.style.letterSpacing = t.big === 'end' ? '2px' : '0'; hd.textContent = t.w;
    } else {
      view('w'); var q = orp(t.w.length);
      wa.textContent = t.w.slice(0, q); wb.textContent = t.w.charAt(q); wc.textContent = t.w.slice(q + 1);
    }
  }
  function play(p) {
    on = p; pi.className = p ? 'ti ti-player-pause' : 'ti ti-player-play'; plb.textContent = p ? 'Pause' : 'Play';
    if (!p) { clearTimeout(tm); tm = null; }
  }
  function endsSentence(w) { return /[.!?]["')]?$/.test(w); }
  function tick() {
    if (i >= T.length) { play(false); return; }
    var t = T[i]; show(t);
    if (t.big === 'end') { i++; pg.style.width = '100%'; play(false); return; }
    if (t.big === 'tbl' || t.big === 'blk' || t.big === 'img') {
      i++; play(false); nt.textContent = 'Read it, then press play to carry on.'; return;
    }
    var d = 60000 / wpm;
    if (t.big) d = 1400;
    else {
      if (t.li) d *= 1.6;
      if (endsSentence(t.w)) d *= 2.2; else if (/[,;:]$/.test(t.w)) d *= 1.5;
      if (t.w.length > 8) d *= 1.2;
    }
    i++;
    if (t.stop) {
      tm = setTimeout(function () { play(false); nt.textContent = 'That was everything that needs you. Press play to carry on.'; }, d);
      return;
    }
    tm = setTimeout(tick, d);
  }
  openBtn.onclick = function () {
    var open = panel.style.display !== 'none';
    panel.style.display = open ? 'none' : 'block';
    if (open) play(false);
  };
  pl.onclick = function () { nt.textContent = ''; if (on) play(false); else { if (i >= T.length) i = 0; play(true); tick(); } };
  rs.onclick = function () { play(false); nt.textContent = ''; i = 0; show(T[0]); };
  bk.onclick = function () {
    var w = on; play(false);
    var j = Math.max(0, i - 2);
    while (j > 0 && !T[j - 1].big && !endsSentence(T[j - 1].w)) j--;
    i = j; show(T[i]); if (w) { play(true); tick(); }
  };
  jump.onchange = function (e) { play(false); nt.textContent = ''; i = +e.target.value; show(T[i]); };
  mode.onclick = function () { play(false); asks = !asks; mode.textContent = asks ? 'Whole reply' : 'Just the asks'; nt.textContent = ''; build(); };
  sp.oninput = function (e) { wpm = +e.target.value; so.textContent = wpm + ' wpm'; };
  if (root.getAttribute('data-open') === '1') { openBtn.style.display = 'none'; panel.style.display = 'block'; }
  build();
})();
