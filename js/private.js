/* Dyski Sound Maps: the private page for one pair, from the link in their score email.
   A page of its own, kept apart from the main site, with the score, how to work with it and the form to send the piece. */
(function () {
  const C = window.SOUNDMAPS, $ = id => document.getElementById(id);
  const Q = new URLSearchParams(location.search);
  const TOKEN = (Q.get("t") || "").trim(), KEY = (Q.get("k") || "").trim();
  let fontCss = "";

  async function apiGet(params) {
    const u = new URL(C.API_URL);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    return (await fetch(u.toString())).json();
  }
  async function apiPost(body) {
    const r = await fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
    return r.json();
  }

  /* map data for a place: the saved copy, or fetch it once and save it. If the saved copy is slow to answer,
     start drawing it fresh at the same time and use whichever arrives first */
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
  async function land() {
    if (!L50) { const t = await fetch("data/land-50m.json").then(r => r.json()); L50 = fixWinding(topojson.feature(t, t.objects.land)); }
  }
  async function withFont(svg) {
    if (!fontCss) {
      const b64 = async u => { const b = new Uint8Array(await fetch(u).then(r => r.arrayBuffer())); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); };
      const [reg, bol] = await Promise.all([b64("fonts/u001-reg.woff2"), b64("fonts/u001-bol.woff2")]);
      fontCss = `@font-face{font-family:"U001";src:url(data:font/woff2;base64,${reg}) format("woff2");font-weight:100 499}@font-face{font-family:"U001";src:url(data:font/woff2;base64,${bol}) format("woff2");font-weight:500 900}`;
    }
    return svg.replace(/^<svg([^>]*)>/, `<svg$1><style>${fontCss}</style>`);
  }

  /* the two names, each in its colour, and a choice of name that starts on whoever opened the page (their own link says who) */
  const nameOf = (p, w) => w === "a" ? p.a.name : p.b.name;
  const colourOf = w => w === "a" ? PA : PB;
  function whoChoice(p, id) {
    /* opened with their own link: their name, fixed. An old link without a key: they choose (with places, in case two names match) */
    if (p.me) return `<p class="stepbody">Your name: <b style="color:${colourOf(p.me)}">${esc(nameOf(p, p.me))}</b>. Not you? Use the link from your own&nbsp;email.</p><input type="hidden" id="${id}" value="${p.me}">`;
    const same = p.a.name === p.b.name, label = w => esc(nameOf(p, w)) + (same ? ` (${esc(p[w].place)})` : "");
    return `<label for="${id}">Your name</label><select id="${id}" required><option value="">Choose your name</option><option value="a">${label("a")}</option><option value="b">${label("b")}</option></select>`;
  }

  /* steps 5 and 6: one of you sends the piece in, once; then each of you says yes to sharing it */
  /* keep the day and month of a date together on one line */
  const keepDate = d => String(d || "").replace(/(\d+) (\S+)$/, "$1\u00a0$2");

  function sendForm(p) {
    p.due = keepDate(p.due);
    const box = $("private");
    if (p.split) return;
    if (p.status === "published") { box.innerHTML = `<h2 class="step"><span>5</span>Send it in</h2><p class="stepbody">Your piece is published and on the map. Thanks for taking part.</p>`; return; }
    const done = p.submitted, yes = p.yes || { a: false, b: false };
    const five = `<h2 class="step"><span>5</span>Send it in</h2>
      <p class="stepbody">${p.due ? `Pieces are due ${esc(p.due)}. ` : ""}One of you sends it in, as you agreed, and you'll both get an email to say it's in. In February we'll share every piece, and we'll send you the details nearer the&nbsp;time.</p>
      ${done ? `<p class="stepbody">Your piece is in: <b>${esc(done.title)}</b>${done.by ? `, sent by ${esc(done.by)}` : ""}. If it needs changing, email <a href="mailto:hello@dyski.co">hello@dyski.co</a>.</p>` : `
      <form class="send" id="submitForm">
        ${whoChoice(p, "swho")}
        <label for="stitle">Title</label><input type="text" id="stitle" required maxlength="100">
        <label for="slink">Link to the WAV file. Google Drive or Dropbox are best. WeTransfer links expire, so please avoid&nbsp;them.</label><input id="slink" type="url" required placeholder="https://">
        <label class="check"><input type="checkbox" id="sown" required> The piece is our own work, with no samples or recordings we don't have permission to&nbsp;use</label>
        <p><button class="primary" type="submit">Send the piece</button><span id="smsg" class="muted"></span></p>
      </form>`}`;
    const both = yes.a && yes.b, mine = p.me && yes[p.me];
    const status = both ? "You've both said yes. Thank you."
      : yes.a || yes.b ? `${esc(nameOf(p, yes.a ? "a" : "b"))} has said yes. Waiting for ${esc(nameOf(p, yes.a ? "b" : "a"))}.` : "";
    const six = `<h2 class="step"><span>6</span>Both say yes</h2>
      <p class="stepbody">Once the piece is in, each of you needs to do this. We only share your piece when you've both said&nbsp;yes.</p>
      ${status ? `<p class="stepbody"><b>${status}</b></p>` : ""}
      ${!done || both || mine ? "" : `
      <form class="send" id="yesForm">
        ${whoChoice(p, "ywho")}
        <label class="check"><input type="checkbox" id="yshare" required> Yes, you can share our piece&nbsp;publicly</label>
        <label for="ywords">What was making this together like for you? (optional)</label><textarea id="ywords" rows="3" maxlength="1000"></textarea>
        <label class="check"><input type="checkbox" id="yquote"> You can quote this, with my&nbsp;name</label>
        <p><button class="primary" type="submit">Send</button><span id="ymsg" class="muted"></span></p>
      </form>`}`;
    box.innerHTML = five + six;
    const again = async () => { try { const q = await apiGet({ action: "pair", t: TOKEN, k: KEY }); if (q && !q.error) { Object.assign(p, q); sendForm(p); } } catch (e) {} };
    const sf = $("submitForm");
    if (sf) sf.onsubmit = async e => {
      e.preventDefault();
      $("smsg").textContent = " Sending…";
      try {
        e.submitter && (e.submitter.disabled = true);
        const r = await apiPost({ action: "submit", t: TOKEN, k: KEY, who: $("swho").value, title: $("stitle").value, link: $("slink").value, own: $("sown").checked });
        if (r.ok) { $("smsg").textContent = " Sent. Thank you."; p.me = p.me || $("swho").value; await again(); } else { $("smsg").textContent = " " + (r.error || "Something went wrong"); e.submitter && (e.submitter.disabled = false); }
      } catch (err) { $("smsg").textContent = " Something went wrong. Please try again."; e.submitter && (e.submitter.disabled = false); }
    };
    const yf = $("yesForm");
    if (yf) yf.onsubmit = async e => {
      e.preventDefault();
      $("ymsg").textContent = " Sending…";
      try {
        const who = $("ywho").value;
        e.submitter && (e.submitter.disabled = true);
        const r = await apiPost({ action: "yes", t: TOKEN, k: KEY, who, share: $("yshare").checked, words: $("ywords").value, quote: $("yquote").checked });
        if (r.ok) { $("ymsg").textContent = " Thank you."; p.me = p.me || who; await again(); } else { $("ymsg").textContent = " " + (r.error || "Something went wrong"); e.submitter && (e.submitter.disabled = false); }
      } catch (err) { $("ymsg").textContent = " Something went wrong. Please try again."; e.submitter && (e.submitter.disabled = false); }
    };
  }

  /* a small still of the main map, drawn the same way: cream land, white sea with grey stipple, the same coastlines and contours,
     both people as blue dots and the orange dashed arc of a pair making a piece. The curve and contours are copied from js/app.js */
  function curve(a, b) {
    const R = Math.PI / 180, [l1, p1] = [a[0] * R, a[1] * R], [l2, p2] = [b[0] * R, b[1] * R];
    const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
    const dd = d / R, n = 64, pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      if (d < 1e-6) { pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); continue; }
      const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
      const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
      const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
      const z = A * Math.sin(p1) + B * Math.sin(p2);
      pts.push([Math.atan2(y, x) / R, Math.atan2(z, Math.sqrt(x * x + y * y)) / R]);
    }
    for (let i = 1; i < pts.length; i++) { while (pts[i][0] - pts[i - 1][0] > 180) pts[i][0] -= 360; while (pts[i][0] - pts[i - 1][0] < -180) pts[i][0] += 360; }
    const ea = Math.max(0.6, 2.2 - Math.abs(a[1]) / 45), eb = Math.max(0.6, 2.2 - Math.abs(b[1]) / 45);
    const fp = ea / (ea + eb), peak = fp ** ea * (1 - fp) ** eb, lift = Math.min(dd * 0.06, 6);
    const s0 = pts[0], s1 = pts[n], cx = s1[0] - s0[0], cy = s1[1] - s0[1], cl = Math.hypot(cx, cy) || 1;
    let nx = -cy / cl, ny = cx / cl;
    if ((ny < 0) === ((s0[1] + s1[1]) / 2 >= 0)) { nx = -nx; ny = -ny; }
    /* long east west routes from northern (or southern) places run up over the pole and off the map.
       Ease those towards a straight line on the map, just enough that the arc peaks inside the map, so it never flattens against the edge */
    const top = Math.min(72, Math.max(Math.abs(s0[1]), Math.abs(s1[1])) + 14);
    const build = (w, ls) => pts.map(([x, y], i) => {
      const f = i / n, k = ls * lift * (f ** ea * (1 - f) ** eb) / peak;
      const sx = s0[0] + cx * f, sy = s0[1] + cy * f;
      return [sx + (x - sx) * w + nx * k, sy + (y - sy) * w + ny * k];
    });
    const high = c => Math.max(...c.map(p => Math.abs(p[1])));
    let out = build(1, 1);
    if (high(out) > top) {
      let lo = 0, hi = 1;
      if (high(build(0, 1)) > top) { let l0 = 0, l1 = 1; for (let i = 0; i < 20; i++) { const m = (l0 + l1) / 2; high(build(0, m)) > top ? l1 = m : l0 = m; } return build(0, l0); }
      for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; high(build(m, 1)) > top ? hi = m : lo = m; }
      out = build(lo, 1);
    }
    return out;
  }
  const LEVELS = [0.5, 50, 100, 200, 300, 500];   /* units of 10 m */
  async function worldGeo() {
    const o = await fetch("data/world-dem.json").then(r => r.json());
    const v = o.dem.split(",").map(Number), z = new Float64Array(o.w * o.h);
    for (let j = 0; j < o.h; j++) { let acc = 0; for (let i = 0; i < o.w; i++) { const n = j * o.w + i; acc = i ? acc + v[n] : v[n]; z[n] = acc; } }
    d3.blur2({ data: z, width: o.w, height: o.h }, .7);
    const lon = x => -180 + (x - .5) / (o.w - 1) * 360, lat = y => o.lat0 + (y - .5) / (o.h - 1) * (o.lat1 - o.lat0);
    const edge = p => p[0] <= .01 || p[1] <= .01 || p[0] >= o.w - .01 || p[1] >= o.h - .01;
    const features = d3.contours().size([o.w, o.h]).thresholds(LEVELS)(Array.from(z)).map(c => {
      const lines = [];
      for (const pg of c.coordinates) for (const ring of pg) {
        let cur = [];
        for (const p of ring) { if (edge(p)) { if (cur.length > 1) lines.push(cur); cur = []; continue; } cur.push([lon(p[0]), lat(p[1])]); }
        if (cur.length > 1) lines.push(cur);
      }
      return { type: "Feature", properties: { coast: c.value < 1 }, geometry: { type: "MultiLineString", coordinates: lines } };
    });
    return { type: "FeatureCollection", features };
  }
  async function worldStill(p) {
    const CREAM = "#f9f8f5", MAPGREY = MAP, W = 360, LAT = [-58, 80];
    const proj = d3.geoMercator().scale(W / (2 * Math.PI)).translate([W / 2, 0]);
    const y0 = proj([0, LAT[1]])[1], y1 = proj([0, LAT[0]])[1], H = Math.round(y1 - y0);
    proj.translate([W / 2, -y0]);
    const path = d3.geoPath(proj);
    const world = await worldGeo();
    /* the sea's stipple: the same seeded dots as the main map, as a repeating pattern */
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, N = 128;
    let dots = ""; for (let i = 0; i < 650; i++) dots += `<circle cx="${(r() * N).toFixed(1)}" cy="${(r() * N).toFixed(1)}" r=".45"/>`;
    const A = [+p.a.lon, +p.a.lat], B = [+p.b.lon, +p.b.lat];
    const xy = ([lon, lat]) => { const q = proj([0, lat]); return [W / 2 + lon / 360 * W, q[1]]; };   /* longitude unwrapped, so the arc can run past the date line */
    const line = curve(A, B).map(xy), d = "M" + line.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L");
    const arc = [-W, 0, W].map(dx => `<path d="${d}" transform="translate(${dx} 0)" fill="none" stroke="${PB}" stroke-width="1.2" stroke-dasharray="7 6"/>`).join("");
    const dot = q => [-W, 0, W].map(dx => `<circle cx="${(q[0] + dx).toFixed(1)}" cy="${q[1].toFixed(1)}" r="7" fill="#5c5c5c" opacity=".14"/><circle cx="${(q[0] + dx).toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.4" fill="${PA}" fill-opacity=".9" stroke="#fff" stroke-width="1.2"/>`).join("");
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="overflow:hidden">
      <defs><pattern id="stip" width="${N}" height="${N}" patternUnits="userSpaceOnUse"><g fill="${MAPGREY}">${dots}</g></pattern><clipPath id="wclip"><rect width="${W}" height="${H}"/></clipPath></defs>
      <g clip-path="url(#wclip)">
      <rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="${H}" fill="url(#stip)"/>
      <path d="${path(L50) || ""}" fill="${CREAM}"/>
      ${world.features.map(f => `<path d="${path(f) || ""}" fill="none" stroke="${MAPGREY}" stroke-width="${f.properties.coast ? .9 : .45}"/>`).join("")}
      ${arc}${dot(xy(A))}${dot(xy(B))}</g></svg>`;
  }

  async function start() {
    let p = null;
    try { if (/^[A-Za-z0-9]{8,64}$/.test(TOKEN)) p = await apiGet({ action: "pair", t: TOKEN, k: KEY }); } catch (e) { p = null; }
    $("pvload").hidden = true;
    if (!p || p.error || !p.a || !p.b) { $("bad").hidden = false; return; }
    /* a replaced pairing: say so at the top, and don't show the old score to work from */
    if (p.split) { $("bad").hidden = false; $("bad").innerHTML = `<h1>This pairing has ended</h1><p>If you're waiting for a new partner, we'll email you your new score. Any questions, email <a href="mailto:hello@dyski.co">hello@dyski.co</a>.</p>`; return; }
    $("mine").hidden = false;
    document.title = `${p.a.place} to ${p.b.place} · Sound Maps | Duets · Dyski`;
    $("scoreTitle").innerHTML = `<span style="color:${PA}">${esc(p.a.place)}</span> to <span style="color:${PB}">${esc(p.b.place)}</span>`;
    /* one person to a line, so a long name or email never breaks in the middle of the other person */
    const person = w => `<span class="person"><span style="color:${colourOf(w)}">${esc(nameOf(p, w))}</span>${p[w].email ? `, <span class="mail">${esc(p[w].email)}</span>` : ""}</span>`;
    $("scoreSub").innerHTML = person("a") + person("b");
    p.due = keepDate(p.due);
    if (p.due) $("dueLead").textContent = ` You have until ${p.due}.`;
    if (p.due) $("dueMake").textContent = `, as long as it's in by ${p.due}`;
    if (p.checkin) $("checkinLine").textContent = " We'll email you both after your first week. Please click one of the two links in it, so we know you're still making it.";
    sendForm(p);
    try {
      await land();
      worldStill(p).then(svg => { $("pairmap").innerHTML = svg; }, () => {});
      const status = s => { const el = $("sload"); if (el) el.textContent = s; };
      const [DA, DB] = await Promise.all([placeData(p.a, status), placeData(p.b, status)]);
      const sc = makeScore(p.a, p.b, DA, DB, p.issued, String(p.id).replace(/\W/g, ""));
      $("sheet").innerHTML = sc.svg;
      $("readings").innerHTML = sc.readings.map(([a, v, n]) => `<tr><td>${esc(a)}<small>${esc(n)}</small></td><td>${esc(v)}</td></tr>`).join("");
      $("downloadPng").onclick = async e => { e.target.textContent = "Preparing…"; try { await downloadPng(await withFont(sc.svg), `sound-maps-${p.a.place}-${p.b.place}.png`.replace(/\s+/g, "-").toLowerCase()); } finally { e.target.textContent = "Download score"; } };

    } catch (e) {
      $("sheet").innerHTML = `<div class="loading">The map could not be drawn just now. Please try again in a few minutes.</div>`;
    }
  }
  start();
})();
