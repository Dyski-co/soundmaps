/* Dyski Sound Maps: "try it with your two places" on a partner edition page.
   Two places in, a Duets score out, drawn in the edition's two colours (data-a and data-b on #try), with its credit line (data-credit).
   Uses the same saved 2 km maps as the rest of the site. */
(function () {
  const C = window.SOUNDMAPS, $ = id => document.getElementById(id), root = $("try");
  if (!root) return;
  const ACC = root.dataset.a, SEC = root.dataset.b, CREDIT = root.dataset.credit || "";
  const slots = [null, null];
  let run = 0;

  async function apiGet(params) { const u = new URL(C.API_URL); Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v)); return (await fetch(u.toString())).json(); }
  async function apiPost(body) { return (await fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) })).json(); }
  const memo = {};
  function placeData(p, onStatus) {
    const key = placeKey(p.lat, p.lon);
    if (!memo[key]) {
      memo[key] = (async () => {
        try { const r = await apiGet({ action: "place", key }); if (r && r.data) return r.data; } catch (e) { /* draw it fresh */ }
        onStatus && onStatus(`Drawing the map of ${p.place}. The first time can take up to a minute.`);
        const data = await fetchPlaceData(p.place, +(+p.lat).toFixed(3), +(+p.lon).toFixed(3));
        apiPost({ action: "saveplace", key, data }).catch(() => {});
        return data;
      })();
      memo[key].catch(() => delete memo[key]);
    }
    return memo[key].then(d => JSON.parse(JSON.stringify(d)));
  }
  const snap = v => Math.round(Math.round(v / 0.01) * 0.01 * 1000) / 1000;

  function finder(i) {
    const q = $("tq" + i), res = $("tr" + i), btn = $("tf" + i), chosen = $("tc" + i);
    const go = async () => {
      const text = q.value.trim();
      if (!text) return;
      res.innerHTML = `<li class="muted">Searching…</li>`;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(text)}`).then(r => r.json());
        if (!r.length) { res.innerHTML = `<li class="muted">Nothing found. Try a town, a postcode or a landmark nearby.</li>`; return; }
        res.innerHTML = r.map((x, k) => `<li><button type="button" data-k="${k}">${esc(x.display_name)}</button></li>`).join("");
        res.querySelectorAll("button").forEach(b => b.onclick = () => {
          const x = r[+b.dataset.k];
          let name = x.name || x.display_name.split(",")[0];
          if (/^[A-Z]{1,2}\d/i.test(name) && x.display_name.split(",").length > 1) name = x.display_name.split(",").map(t => t.trim()).find(t => t && !/\d/.test(t)) || name;
          res.innerHTML = ""; q.value = "";
          slots[i] = { place: name.slice(0, 40), lat: snap(+x.lat), lon: snap(+x.lon) };
          show(i); draw();
        });
      } catch (e) { res.innerHTML = `<li class="muted">Search is not available just now. Please try again in a moment.</li>`; }
    };
    btn.onclick = go;
    q.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
    chosen.querySelector("button").onclick = () => { slots[i] = null; show(i); draw(); q.focus(); };
  }
  function show(i) {
    const p = slots[i], chosen = $("tc" + i), find = $("tfind" + i);
    chosen.hidden = !p; find.hidden = !!p;
    if (p) chosen.querySelector(".nm").textContent = p.place;
  }

  async function draw() {
    const me = ++run, sheet = $("tsheet");
    if (!slots[0] || !slots[1]) { sheet.innerHTML = `<div class="loading">Add two places to draw their score</div>`; return; }
    sheet.innerHTML = `<div class="loading" id="tmsg">Drawing your score…</div>`;
    const status = s => { const el = $("tmsg"); if (el && me === run) el.textContent = s; };
    try {
      if (!L50) { const t = await fetch("/data/land-50m.json").then(r => r.json()); L50 = fixWinding(topojson.feature(t, t.objects.land)); }
      const A = slots[0], B = slots[1];
      const [DA, DB] = await Promise.all([placeData(A, status), placeData(B, status)]);
      if (me !== run) return;
      const when = new Date().toISOString().slice(0, 16) + ":00Z";
      const svg = makeScore(A, B, DA, DB, when, "ed").svg.split("#2433d6").join(ACC).split("#e8650a").join(SEC).split("Working on a piece now").join(esc(CREDIT));
      sheet.innerHTML = svg;
    } catch (e) {
      if (me === run) sheet.innerHTML = `<div class="loading">The maps couldn't be drawn just now. Please try again in a moment.</div>`;
    }
  }

  finder(0); finder(1); show(0); show(1); draw();
})();
