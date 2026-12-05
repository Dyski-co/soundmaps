/* Fetches the map data for one place, in the visitor's browser:
   heights from Terrain Tiles (public elevation data on Amazon) and features from OpenStreetMap (Overpass API).
   Returns the packed form that is saved to Drive and read by score.js. */
(function () {
  const HALF = 1.0;   // km from the centre to each edge, so each map is 2 km across
  const NG = 130;     // height grid size
  const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

  const bbox = (lat, lon) => {
    const dLat = HALF / 111.32, dLon = HALF / (111.32 * Math.cos(lat * Math.PI / 180));
    return { s: lat - dLat, n: lat + dLat, w: lon - dLon, e: lon + dLon };
  };

  async function terrain(lat, lon) {
    const b = bbox(lat, lon), z = 14, N = 2 ** z;
    const tx = l => (l + 180) / 360 * N;
    const ty = a => { const r = a * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * N; };
    const x0 = Math.floor(tx(b.w)), x1 = Math.floor(tx(b.e)), y0 = Math.floor(ty(b.n)), y1 = Math.floor(ty(b.s));
    const cw = (x1 - x0 + 1) * 256, ch = (y1 - y0 + 1) * 256;
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    const jobs = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      jobs.push(fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`)
        .then(r => { if (!r.ok) throw new Error("height tile " + r.status); return r.blob(); })
        .then(createImageBitmap).then(bm => cx.drawImage(bm, (x - x0) * 256, (y - y0) * 256)));
    }
    await Promise.all(jobs);
    const im = cx.getImageData(0, 0, cw, ch).data, out = new Int16Array(NG * NG);
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
      const la = b.n - (b.n - b.s) * j / (NG - 1), lo = b.w + (b.e - b.w) * i / (NG - 1);
      const px = Math.min(cw - 1, Math.floor((tx(lo) - x0) * 256)), py = Math.min(ch - 1, Math.floor((ty(la) - y0) * 256));
      const k = (py * cw + px) * 4;
      out[j * NG + i] = Math.round((im[k] * 256 + im[k + 1] + im[k + 2] / 256) - 32768);
    }
    return out;
  }

  /* simplify a line; closed rings are split in two so they keep their shape */
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    const f = pts[0], l = pts[pts.length - 1];
    if (f[0] === l[0] && f[1] === l[1] && pts.length > 3) {
      const mid = Math.floor(pts.length / 2);
      return rdp(pts.slice(0, mid + 1), eps).slice(0, -1).concat(rdp(pts.slice(mid), eps));
    }
    let dm = 0, ix = 0; const L = Math.hypot(l[0] - f[0], l[1] - f[1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const d = L ? Math.abs((l[0] - f[0]) * (f[1] - p[1]) - (f[0] - p[0]) * (l[1] - f[1])) / L : Math.hypot(p[0] - f[0], p[1] - f[1]);
      if (d > dm) { dm = d; ix = i; }
    }
    if (dm > eps) return rdp(pts.slice(0, ix + 1), eps).slice(0, -1).concat(rdp(pts.slice(ix), eps));
    return [f, l];
  }

  function cls(t) {
    if (t.natural === "coastline") return "coast";
    if (t.waterway === "river" || t.waterway === "canal") return "river";
    if (t.waterway) return "stream";
    if (t.natural === "water" || t.landuse === "reservoir" || t.landuse === "basin" || t.water) return "water";
    if (t.natural === "wetland") return "marsh";
    if (t.natural === "wood" || t.landuse === "forest") return "wood";
    if (t.natural === "heath" || t.natural === "grassland" || t.natural === "moor") return "moor";
    if (t.natural === "scrub") return "scrub";
    if (t.natural === "sand" || t.natural === "beach") return "sand";
    if (t.natural === "cliff") return "cliff";
    if (t.natural === "scree" || t.natural === "bare_rock") return "rock";
    if (t.building) return "bldg";
    if (t.barrier) return "hedge";
    if (t.highway) {
      const h = t.highway;
      if (h === "motorway") return "mway";
      if (h === "trunk" || h === "primary") return "aroad";
      if (h === "secondary") return "broad";
      if (h === "tertiary" || h === "unclassified" || h === "residential") return "minor";
      if (h === "track") return "track";
      return "path";
    }
    if (t.railway) return "rail";
    if (t.natural === "peak" || t.natural === "hill") return "peak";
    if (t.man_made === "survey_point") return "trig";
    return null;
  }

  /* ask two map servers at once and use whichever answers first, so one busy server can't hold up a score;
     if both fail, try the next two, then go round once more after a pause */
  async function overpass(q) {
    let last;
    const ask = url => {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
      const job = fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), signal: ctl.signal })
        .then(r => { if (!r.ok) throw new Error("map server " + r.status); return r.json(); })
        .finally(() => clearTimeout(timer));
      return { job, stop: () => ctl.abort() };
    };
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < OVERPASS.length; i += 2) {
        const asks = OVERPASS.slice(i, i + 2).map(ask);
        try {
          const j = await Promise.any(asks.map(a => a.job));
          asks.forEach(a => a.stop());
          return j;
        } catch (e) { last = (e.errors && e.errors[0]) || e; }
      }
      await new Promise(res => setTimeout(res, 5000));
    }
    throw last;
  }

  async function features(lat, lon) {
    const b = bbox(lat, lon), bb = `${b.s},${b.w},${b.n},${b.e}`;
    const q = `[out:json][timeout:90];(` +
      `way["natural"~"^(water|wood|heath|scrub|sand|beach|cliff|wetland|scree|bare_rock|grassland|moor|coastline)$"](${bb});` +
      `relation["natural"~"^(water|wood)$"](${bb});relation["landuse"="forest"](${bb});` +
      `way["waterway"~"^(river|stream|canal|drain|ditch)$"](${bb});` +
      `way["landuse"~"^(forest|reservoir|basin)$"](${bb});` +
      `way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|track|footway|path|bridleway)$"](${bb});` +
      `way["building"](${bb});way["barrier"~"^(hedge|wall|fence)$"](${bb});` +
      `way["railway"~"^(rail|light_rail)$"](${bb});node["natural"~"^(peak|hill)$"](${bb});node["man_made"="survey_point"](${bb});` +
      `);out geom qt;`;
    const j = await overpass(q);
    const P = (la, lo) => [Math.round((lo - b.w) / (b.e - b.w) * 1000), Math.round((b.n - la) / (b.n - b.s) * 1000)];
    const out = [];
    const closed = g => g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon ? 1 : 0;
    for (const e of j.elements) {
      const t = e.tags || {}, c = cls(t);
      if (!c) continue;
      const nm = t.name || "", rf = t.ref || "", ele = t.ele || "";
      if (e.type === "node") { out.push([c, P(e.lat, e.lon), nm, rf, ele]); continue; }
      if (e.type === "way" && e.geometry) { out.push([c, rdp(e.geometry.map(q => P(q.lat, q.lon)), 1.6).flat(), nm, rf, ele, closed(e.geometry)]); continue; }
      if (e.type === "relation") for (const m of e.members || []) {
        if (m.geometry && m.role !== "inner") out.push([c, rdp(m.geometry.map(q => P(q.lat, q.lon)), 1.6).flat(), nm, rf, ele, closed(m.geometry)]);
      }
    }
    /* in busy towns drop the shortest footpaths and the smallest buildings so the sheet stays light */
    const len = a => { let L = 0; for (let i = 2; i < a.length; i += 2) L += Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]); return L; };
    let res = out;
    if (res.filter(f => f[0] === "path").length > 1200) res = res.filter(f => !(f[0] === "path" && len(f[1]) < 100));
    const bl = res.filter(f => f[0] === "bldg");
    if (bl.length > 3000) {
      const cut = bl.map(f => len(f[1])).sort((a, b) => b - a)[3000];
      res = res.filter(f => !(f[0] === "bldg" && len(f[1]) <= cut));
    }
    return res;
  }

  /* public: fetch and pack one place */
  window.fetchPlaceData = async function (name, lat, lon) {
    const [dem, f] = await Promise.all([terrain(lat, lon), features(lat, lon)]);
    const dl = [];
    for (let i = 0; i < dem.length; i++) dl.push(i % NG ? dem[i] - dem[i - 1] : dem[i]);
    return { name, lat, lon, half: HALF, ng: NG, dem: dl.join(","), f };
  };
  /* 2 km maps are saved under the longitude plus 360, a value no real place has,
     so they never mix with the older 3.6 km maps and the backend's key format stays the same */
  window.placeKey = (lat, lon) => `${(+lat).toFixed(3)},${(+lon + 360).toFixed(3)}`;
})();
