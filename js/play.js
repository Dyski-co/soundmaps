/* Dyski Sound Maps: a score for up to five places. A sandbox page, shared by link only.
   The sheet is split around its centre into one part per place. Each place sits in the direction it lies from
   the middle of all the places, so the dividing lines follow the real compass angles between them.
   With two places this is the same split as a Duets score. */
(function () {
  const C = window.SOUNDMAPS, $ = id => document.getElementById(id);
  const COLS = ["#2433d6", "#e8650a", "#178a62", "#b3249b", "#8a6d00"];
  const MAX = 5;
  let places = [], when = new Date().toISOString().slice(0, 16) + ":00Z", last = null, fontCss = "", run = 0;

  /* ---------- map data: the saved copy, or draw it fresh and save it (as the alumni page does) ---------- */
  async function apiGet(params) { const u = new URL(C.API_URL); Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v)); return (await fetch(u.toString())).json(); }
  async function apiPost(body) { return (await fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })).json(); }
  const memo = {};
  function placeData(p, onStatus) {
    const key = placeKey(p.lat, p.lon);
    if (memo[key]) return memo[key].then(d => JSON.parse(JSON.stringify(d)));
    memo[key] = new Promise((resolve, reject) => {
      let done = false, fresh = null;
      const go = () => {
        if (fresh) return fresh;
        onStatus && onStatus(`Drawing the map of ${p.place}…`);
        fresh = fetchPlaceData(p.place, +(+p.lat).toFixed(3), +(+p.lon).toFixed(3)).then(data => {
          if (!done) { done = true; resolve(data); apiPost({ action: "saveplace", key, data }).catch(() => {}); }
        }, e => { if (!done) { done = true; reject(e); } });
        return fresh;
      };
      const timer = setTimeout(go, 2500);
      apiGet({ action: "place", key }).then(r => {
        if (done) return;
        if (r && r.data) { done = true; clearTimeout(timer); resolve(r.data); } else { clearTimeout(timer); go(); }
      }, () => { clearTimeout(timer); go(); });
    });
    memo[key].catch(() => delete memo[key]);
    return memo[key].then(d => JSON.parse(JSON.stringify(d)));
  }
  async function land() { if (!L50) { const t = await fetch("data/land-50m.json").then(r => r.json()); L50 = fixWinding(topojson.feature(t, t.objects.land)); } }
  async function withFont(svg) {
    if (!fontCss) {
      const b64 = async u => { const b = new Uint8Array(await fetch(u).then(r => r.arrayBuffer())); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); };
      const [reg, bol] = await Promise.all([b64("fonts/u001-reg.woff2"), b64("fonts/u001-bol.woff2")]);
      fontCss = `@font-face{font-family:"U001";src:url(data:font/woff2;base64,${reg}) format("woff2");font-weight:100 499}@font-face{font-family:"U001";src:url(data:font/woff2;base64,${bol}) format("woff2");font-weight:500 900}`;
    }
    return svg.replace(/^<svg([^>]*)>/, `<svg$1><style>${fontCss}</style>`);
  }
  const snap = v => Math.round(Math.round(v / 0.01) * 0.01 * 1000) / 1000;

  /* ---------- the sheet split by compass angle ---------- */
  /* where a ray from c at compass angle a (0 is up, clockwise) leaves the rectangle */
  function rayHit(c, a, X0, Y0, W, H) {
    const dx = Math.sin(a), dy = -Math.cos(a);
    let t = 1e9;
    if (dx > 1e-9) t = Math.min(t, (X0 + W - c[0]) / dx); if (dx < -1e-9) t = Math.min(t, (X0 - c[0]) / dx);
    if (dy > 1e-9) t = Math.min(t, (Y0 + H - c[1]) / dy); if (dy < -1e-9) t = Math.min(t, (Y0 - c[1]) / dy);
    return [c[0] + dx * t, c[1] + dy * t];
  }
  /* each place's direction from the middle of them all, pushed apart so no part is too thin to hold a map */
  function directions(ps) {
    const mid = d3.geoCentroid({ type: "MultiPoint", coordinates: ps.map(p => [p.lon, p.lat]) });
    const ctr = { lat: mid[1], lon: mid[0] };
    let a = ps.map(p => distKm(ctr, p) < 0.01 ? 0 : rad(bearing(ctr, p)));
    const n = a.length, minGap = Math.min(rad(70), 2 * Math.PI / n * 0.6);
    const order = a.map((_, i) => i).sort((i, j) => a[i] - a[j]);
    let s = order.map(i => a[i]);
    for (let it = 0; it < 200; it++) {
      let moved = false;
      for (let k = 0; k < n; k++) {
        const k2 = (k + 1) % n, gap = ((s[k2] - s[k]) + 4 * Math.PI) % (2 * Math.PI) || (n === 1 ? 2 * Math.PI : 0);
        if (gap < minGap - 1e-6) { const push = (minGap - gap) / 2; s[k] -= push; s[k2] += push; moved = true; }
      }
      if (!moved) break;
    }
    s = s.map(x => (x % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI));
    const out = []; order.forEach((i, k) => out[i] = s[k]);
    return { dirs: out, order: order };
  }
  function sectors(ps, c, X0, Y0, W, H) {
    const { dirs, order } = directions(ps), n = ps.length, polys = [], cuts = [];
    for (let k = 0; k < n; k++) {
      const i = order[k], prev = dirs[order[(k - 1 + n) % n]], next = dirs[order[(k + 1) % n]], me = dirs[i];
      let gPrev = (me - prev + 2 * Math.PI) % (2 * Math.PI), gNext = (next - me + 2 * Math.PI) % (2 * Math.PI);
      if (n === 1) { gPrev = gNext = Math.PI; }
      const a0 = me - gPrev / 2, a1 = me + gNext / 2, pg = [c];
      for (let a = a0; a < a1; a += rad(1.5)) pg.push(rayHit(c, a, X0, Y0, W, H));
      pg.push(rayHit(c, a1, X0, Y0, W, H));
      polys[i] = pg; cuts.push(a1);
    }
    return { polys, cuts, dirs };
  }

  function makeMany(ps, DS, whenIso, key) {
    DS.forEach(decode);
    const d = new Date(whenIso), day = whenIso.slice(0, 10), n = ps.length;
    const all = ps.map(p => `${p.lat.toFixed(3)},${p.lon.toFixed(3)}`).join("|") + "|" + day;
    const rM = rng(hashStr("m|" + all));
    const X0 = 40, Y0 = 40, W = 600, H = 627, c = [X0 + W / 2, Y0 + H / 2], s = .95;
    const { polys, cuts } = sectors(ps, c, X0, Y0, W, H);
    const pstr = pg => "M" + pg.map(p => p.map(q => q.toFixed(1)).join(" ")).join("L") + "Z";
    /* a sector's map and marks sit at its middle, pulled a little out from the centre so they are not crowded there */
    const ctrs = polys.map(pg => { const pc = d3.polygonCentroid(pg); return [c[0] + (pc[0] - c[0]) * 1.08, c[1] + (pc[1] - c[1]) * 1.08]; });
    const mk = cc => (u, w) => [cc[0] + (u - 500) * s, cc[1] + (w - 500) * s];
    let o = `<svg viewBox="0 0 1000 707" xmlns="http://www.w3.org/2000/svg" font-family="U001,Helvetica,Arial,sans-serif"><rect width="1000" height="707" fill="#fff"/><defs><clipPath id="fr${key}"><rect x="${X0}" y="${Y0}" width="${W}" height="${H}"/></clipPath></defs>`;
    ps.forEach((p, i) => {
      o += `<clipPath id="s${key}${i}"><path d="${pstr(polys[i])}"/></clipPath><path d="${pstr(polys[i])}" fill="${i % 2 ? "#f9f8f5" : "#fcfcfb"}"/><g clip-path="url(#s${key}${i})">${localMap(DS[i], mk(ctrs[i]), rM, i % 2 === 1)}</g>`;
    });
    /* dividing lines, from the centre out along each compass angle */
    o += `<g clip-path="url(#fr${key})">` + cuts.map(a => { const e = rayHit(c, a, X0, Y0, W, H); return `<path d="M${c[0]} ${c[1]}L${e[0].toFixed(1)} ${e[1].toFixed(1)}" stroke="${MAP}" stroke-width=".9"/>`; }).join("");
    /* the route, in the order the places were added: each leg half in one place's colour, half in the next */
    for (let i = 0; i < n - 1; i++) {
      const a = ctrs[i], b = ctrs[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      o += `<path d="M${a[0]} ${a[1]}L${m[0]} ${m[1]}" stroke="${COLS[i]}" stroke-width="1.2" stroke-dasharray="7 6"/><path d="M${m[0]} ${m[1]}L${b[0]} ${b[1]}" stroke="${COLS[i + 1]}" stroke-width="1.2" stroke-dasharray="7 6"/>`;
    }
    const M = ps.map((p, i) => placeMarks(p, DS[i], d, rng(hashStr(i + "|" + all)), polys[i], ctrs[i], COLS[i], X0, Y0, W, H, mk(ctrs[i])));
    o += M.map(x => x.svg).join("") + `</g><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="none" stroke="${MAP}"/>`;
    /* side panel */
    const LX = 670, LW = 290;
    o += `<rect x="${LX}" y="${Y0}" width="${LW}" height="${H}" fill="none" stroke="${MAP}"/><path d="M${LX} ${Y0 + H - 58}h${LW}" stroke="${MAP}"/>`;
    const rc = [LX + LW / 2, Y0 + 110], RR = 78, mid = d3.geoCentroid({ type: "MultiPoint", coordinates: ps.map(p => [p.lon, p.lat]) });
    const rp = d3.geoAzimuthalEquidistant().rotate([-mid[0], -mid[1]]).clipAngle(90).fitExtent([[rc[0] - RR + 16, rc[1] - RR + 16], [rc[0] + RR - 16, rc[1] + RR - 16]], { type: "MultiPoint", coordinates: ps.map(p => [p.lon, p.lat]) });
    rp.clipExtent([[rc[0] - RR - 30, rc[1] - RR - 30], [rc[0] + RR + 30, rc[1] + RR + 30]]);
    const rpath = d3.geoPath(rp);
    let legs = "", km = 0;
    for (let i = 0; i < n - 1; i++) {
      const A = [ps[i].lon, ps[i].lat], B = [ps[i + 1].lon, ps[i + 1].lat], gm = d3.geoInterpolate(A, B);
      km += distKm(ps[i], ps[i + 1]);
      legs += `<path d="${rpath({ type: "LineString", coordinates: [A, gm(.5)] })}" fill="none" stroke="${COLS[i]}" stroke-width="1.4"/><path d="${rpath({ type: "LineString", coordinates: [gm(.5), B] })}" fill="none" stroke="${COLS[i + 1]}" stroke-width="1.4"/>`;
    }
    o += `<clipPath id="rc${key}"><circle cx="${rc[0]}" cy="${rc[1]}" r="${RR}"/></clipPath><g clip-path="url(#rc${key})"><path d="${rpath(L50) || ""}" fill="none" stroke="${MAP}" stroke-width=".6"/>${legs}</g><circle cx="${rc[0]}" cy="${rc[1]}" r="${RR}" fill="none" stroke="${MAP}"/>`;
    ps.forEach((p, i) => { const q = rp([p.lon, p.lat]); if (q) o += `<circle cx="${q[0]}" cy="${q[1]}" r="3.6" fill="${COLS[i]}"/>`; });
    o += `<text x="${rc[0]}" y="${rc[1] + RR + 18}" text-anchor="middle" font-size="11" fill="${TXT}">${Math.round(km).toLocaleString("en-GB")} km</text>`;
    /* the places, one per line in their colours */
    const fs = n > 3 ? 16 : 18, lh = n > 3 ? 21 : 24;
    ps.forEach((p, i) => o += `<text x="${LX + 16}" y="${Y0 + 236 + i * lh}" font-size="${fitSize(p.place, LW - 32, fs, 11)}" font-weight="300" fill="${COLS[i]}">${esc(p.place)}</text>`);
    /* symbols: each place adds its own, none repeated, at most seven on a sheet */
    const used = new Set(), per = Math.max(1, Math.floor(7 / n)), rS = rng(hashStr("g|" + all));
    const gy = Y0 + 236 + (n - 1) * lh + 40;
    let gi = 0;
    ps.forEach((p, i) => {
      const rg = DS[i].zmax - Math.max(0, DS[i].zmin), k = Math.min(per, rg < 50 ? 1 : rg < 150 ? 2 : 3);
      for (let j = 0; j < k && gi < 7; j++) { let g; do { g = Math.floor(rS() * GLYPHS.length); } while (used.has(g)); used.add(g); o += glyph(g, LX + 16 + gi * 36, gy, 1.4, COLS[i]); gi++; }
    });
    const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const utc = String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0");
    o += `<g font-size="10" fill="${TXT}"><text x="${LX + 16}" y="${Y0 + H - 40}">Sound Maps · Dyski</text><text x="${LX + 16}" y="${Y0 + H - 26}">${esc(date)}, ${utc} UTC</text>` +
      `<text x="${LX + 16}" y="${Y0 + H - 12}">Sun time ${M.map((x, i) => `<tspan fill="${COLS[i]}">${hhmm(x.t)}</tspan>`).join(" ")}</text></g></svg>`;
    return { svg: o };
  }

  /* ---------- the page ---------- */
  function listPlaces() {
    $("plist").innerHTML = places.map((p, i) => `<li><span class="sw" style="background:${COLS[i]}"></span><span class="nm">${esc(p.place)}</span><button type="button" class="linkish" data-i="${i}" aria-label="Remove ${esc(p.place)}">Remove</button></li>`).join("");
    $("plist").querySelectorAll("button").forEach(b => b.onclick = () => { places.splice(+b.dataset.i, 1); changed(); });
    $("addbox").hidden = places.length >= MAX;
    $("count").textContent = places.length < 2 ? `Add at least ${2 - places.length} more` : places.length < MAX ? `You can add ${MAX - places.length} more` : "That's five, the most a sheet can hold";
  }
  function changed() {
    listPlaces();
    history.replaceState(null, "", places.length ? "?" + shareQuery() : location.pathname);
    draw();
  }
  function shareQuery() {
    return "p=" + places.map(p => `${p.lat},${p.lon},${encodeURIComponent(p.place)}`).join("|") + "&d=" + encodeURIComponent(when);
  }
  async function draw() {
    const me = ++run;
    $("tools").hidden = true;
    if (places.length < 2) { $("sheet").innerHTML = `<div class="loading">Add two places or more to draw a score</div>`; return; }
    $("sheet").innerHTML = `<div class="loading" id="msg">Drawing your score…</div>`;
    const status = s => { const el = $("msg"); if (el && me === run) el.textContent = s; };
    try {
      await land();
      const ps = places.slice(), DS = await Promise.all(ps.map(p => placeData(p, status)));
      if (me !== run) return;
      last = makeMany(ps, DS, when, "pl");
      $("sheet").innerHTML = last.svg;
      $("tools").hidden = false;
    } catch (e) {
      if (me === run) $("sheet").innerHTML = `<div class="loading">The maps couldn't be drawn just now. Please try again in a moment.</div>`;
    }
  }
  function fileName(ext) { return ("sound-maps-" + places.map(p => p.place).join("-")).replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 80) + "." + ext; }

  function finder() {
    const go = async () => {
      const text = $("q").value.trim();
      if (!text) return;
      $("res").innerHTML = `<li class="muted">Searching…</li>`;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(text)}`).then(r => r.json());
        if (!r.length) { $("res").innerHTML = `<li class="muted">Nothing found. Try a town, a postcode or a landmark nearby.</li>`; return; }
        $("res").innerHTML = r.map((x, i) => `<li><button type="button" data-i="${i}">${esc(x.display_name)}</button></li>`).join("");
        $("res").querySelectorAll("button").forEach(b => b.onclick = () => {
          const x = r[+b.dataset.i];
          let name = x.name || x.display_name.split(",")[0];
          /* a postcode is shown by the town it is in */
          if (/^[A-Z]{1,2}\d/i.test(name) && x.display_name.split(",").length > 1) name = x.display_name.split(",").map(t => t.trim()).find(t => t && !/\d/.test(t)) || name;
          $("res").innerHTML = ""; $("q").value = "";
          places.push({ place: name.slice(0, 40), lat: snap(+x.lat), lon: snap(+x.lon) });
          changed();
        });
      } catch (e) { $("res").innerHTML = `<li class="muted">Search is not available just now. Please try again in a moment.</li>`; }
    };
    $("find").onclick = go;
    $("q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
  }

  function start() {
    const q = new URLSearchParams(location.search);
    if (q.get("d") && !isNaN(Date.parse(q.get("d")))) when = q.get("d");
    (q.get("p") || "").split("|").filter(Boolean).slice(0, MAX).forEach(s => {
      const [lat, lon, ...name] = s.split(","), la = +lat, lo = +lon;
      if (isFinite(la) && isFinite(lo) && Math.abs(la) <= 90) places.push({ lat: snap(la), lon: snap(lo), place: decodeURIComponent(name.join(",")).slice(0, 40) || "Somewhere" });
    });
    finder();
    $("redraw").onclick = () => { when = new Date().toISOString().slice(0, 16) + ":00Z"; changed(); };
    $("dpng").onclick = async e => { const t = e.target.textContent; e.target.textContent = "Preparing…"; try { await downloadPng(await withFont(last.svg), fileName("png")); } finally { e.target.textContent = t; } };
    $("dsvg").onclick = async () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([await withFont(last.svg)], { type: "image/svg+xml" })); a.download = fileName("svg"); document.body.appendChild(a); a.click(); a.remove(); };
    $("share").onclick = async () => {
      const url = location.origin + location.pathname + "?" + shareQuery();
      try { await navigator.clipboard.writeText(url); $("shared").textContent = "Link copied. Anyone who opens it sees this same score."; }
      catch (e) { $("shared").textContent = url; }
    };
    changed();
  }
  start();
})();
