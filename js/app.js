/* Dyski Sound Maps: the public map, sign up, and score pages. */
(function () {
  const C = window.SOUNDMAPS, DEMO = !C.API_URL;
  const $ = id => document.getElementById(id);
  /* where someone heard about it, from links like soundmaps.dyski.co/join?via=bathspa. Kept for the visit so it survives moving around the site */
  const VIA = (() => {
    const q = (new URLSearchParams(location.search).get("via") || "").replace(/[^\w.-]/g, "").slice(0, 60);
    try { if (q) sessionStorage.setItem("smvia", q); return sessionStorage.getItem("smvia") || ""; } catch (e) { return q; }
  })();
  let demoPlaces = null, published = [], pin = null, picking = false, current = -1;

  /* ---------- talking to the Google Sheet ---------- */
  async function apiGet(params) {
    const u = new URL(C.API_URL);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    const r = await fetch(u.toString());
    return r.json();
  }
  async function apiPost(body) {
    const r = await fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) });
    return r.json();
  }

  /* ---------- demo data, used while API_URL is empty ---------- */
  const DEMO_PEOPLE = {
    a: { name: "Ellis Penrose", place: "Falmouth" }, b: { name: "Kenji Mori", place: "Kyoto" },
    c: { name: "Sigrún Hall", place: "Reykjavík" }, d: { name: "Tess Avery", place: "Wellington" },
    e: { name: "Ana Ruiz", place: "Valparaíso" }, f: { name: "Mira Okafor", place: "Cape Town" },
    g: { name: "Sam Kerr", place: "Penzance" }, h: { name: "Lou Martin", place: "Cardiff" }
  };
  const DEMO_ALBUM = '<iframe src="https://bandcamp.com/EmbeddedPlayer/album=3348224861/size=large"></iframe>';
  const DEMO_PAIRS = [
    ["d1", "a", "b", "2026-11-12T09:00:00Z", "Low water, high temple"],
    ["d2", "c", "d", "2026-11-08T11:00:00Z", "Two kinds of light"],
    ["d3", "e", "f", "2026-11-03T15:00:00Z", "Ascensor"],
    ["d4", "g", "h", "2026-11-20T10:00:00Z", "Estuary to estuary"]
  ];
  function demoPerson(k) { const p = DEMO_PEOPLE[k], d = demoPlaces[p.place]; return { name: p.name, place: p.place, lat: d.lat, lon: d.lon, example: true }; }
  function demoPublished() {
    return DEMO_PAIRS.map(([id, a, b, issued, title]) => ({ id, issued, status: "published", example: true, a: demoPerson(a), b: demoPerson(b), track: { title, bandcamp: DEMO_ALBUM, audio: "" } }));
  }
  let showingExamples = false;

  /* ---------- map data for a place: saved copy, or fetch it once ---------- */
  /* each place's map is kept for the rest of the visit, and a map already being fetched is shared,
     so choosing a place, seeing the preview and signing up never fetch the same map twice */
  const placeMem = {};
  function placeData(p, onStatus) {
    /* offline only: the bundled example maps. Online, examples use the same saved 2 km maps as everyone else */
    if (DEMO) {
      const d = demoPlaces[p.place];
      if (d) return Promise.resolve(JSON.parse(JSON.stringify(d)));
    }
    const key = placeKey(p.lat, p.lon);
    if (!placeMem[key]) {
      placeMem[key] = (async () => {
        if (!DEMO) {
          try { const r = await apiGet({ action: "place", key }); if (r.data) return r.data; } catch (e) { /* fall through and fetch */ }
        }
        onStatus && onStatus(`Drawing the map of ${p.place}. The first time can take up to a minute.`);
        const data = await fetchPlaceData(p.place, +(+p.lat).toFixed(3), +(+p.lon).toFixed(3));
        if (!DEMO) apiPost({ action: "saveplace", key, data }).catch(() => {});
        return data;
      })();
      placeMem[key].catch(() => { delete placeMem[key]; });
    }
    return placeMem[key].then(d => JSON.parse(JSON.stringify(d)));
  }

  /* ---------- the world map: contour lines only, drawn live from real height data,
     so new detail appears as you zoom in. MapLibre + maplibre-contour, Terrain Tiles heights. ---------- */
  const PA = "#2433d6", PB = "#e8650a", MAPGREY = "#767676", CREAM = "#f9f8f5",   /* the same grey, blue and orange as the scores */
        box = $("worldbox");
  const DEM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  let map = null, mapReady = false, pinMarker = null, people = null;
  const demSource = new mlcontour.DemSource({ url: DEM, encoding: "terrarium", maxzoom: 13, worker: true, cacheSize: 200 });
  demSource.setupMaplibre(maplibregl);

  /* zoomed out, the world is drawn from our own smoothed height grid (cleaner at this scale);
     from zoom 3 the live Terrain Tiles contours take over and keep adding detail */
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

  /* the line between two people. It follows the shortest route round the globe, then lifts off it:
     further apart means a higher arc, and each place sets how steeply the line leaves it
     (near the equator it climbs fast, nearer a pole it rises slowly, so the peak leans that way).
     The same pair always gets the same curve. */
  /* one colour per line: orange while a pair is making a piece, blue once it is a finished track */
  const WORKING = PB, FINISHED = PA;
  const curves = {};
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
  /* the curve as short pieces, each in its own shade between the two colours, cut where it crosses the date line */
  function pieces(pts, props) {
    const out = [], n = pts.length - 1, step = n; /* one piece (split only at the date line) so the dashes run evenly */
    const wrap = x => ((x + 180) % 360 + 360) % 360 - 180;
    for (let i = 0; i < n; i += step) {
      const j = Math.min(i + step, n), seg = pts.slice(i, j + 1), colour = props.colour;
      let cur = [], k = Math.floor((seg[0][0] + 180) / 360);
      seg.forEach((q, m) => {
        const kq = Math.floor((q[0] + 180) / 360);
        if (m && kq !== k) {
          const p = seg[m - 1], e = (kq > k ? k + 1 : k) * 360 - 180, t = (e - p[0]) / (q[0] - p[0]), y = p[1] + (q[1] - p[1]) * t;
          cur.push([e - k * 360, y]); out.push(cur); cur = [[e - kq * 360, y]]; k = kq;
        }
        cur.push([q[0] - k * 360, q[1]]);
      });
      out.push(cur);
      out.forEach(c => c.colour = c.colour || colour);
    }
    return out.filter(c => c.length > 1).map(c => ({ type: "Feature", properties: Object.assign({}, props, { colour: c.colour }), geometry: { type: "LineString", coordinates: c } }));
  }
  function curveFor(a, b) {
    const pts = curve(a, b), R = Math.PI / 180;
    const dd = Math.acos(Math.min(1, Math.sin(a[1] * R) * Math.sin(b[1] * R) + Math.cos(a[1] * R) * Math.cos(b[1] * R) * Math.cos((b[0] - a[0]) * R))) / R;
    pts.dd = Math.round(dd / 2.5); /* about one dash per piece at world zoom */
    return pts;
  }
  const day = v => { const t = Date.parse(v); return isFinite(t) ? Math.floor(t / 864e5) : 0; };

  function trackGeo() {
    const f = [];
    published.forEach(p => {
      const a = [p.a.lon, p.a.lat], b = [p.b.lon, p.b.lat], pts = curveFor(a, b);
      const ex = !!(showingExamples || p.example);
      curves[p.id] = pts;
      const props = { id: p.id, colour: FINISHED, ex: ex ? 1 : 0, t: day(p.published || p.issued), title: `${ex ? "Example. " : ""}${p.track.title}: ${p.a.place} to ${p.b.place}` };
      f.push(...pieces(pts, props));
      f.push({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: a } });
      f.push({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: b } });
    });
    return { type: "FeatureCollection", features: f };
  }
  /* each ring starts at its own point in the cycle, fixed by the place, so the rings pulse one after another rather than all at once */
  function phase(la, lo) { const x = Math.sin(la * 12.9898 + lo * 78.233) * 43758.5453; return x - Math.floor(x); }
  function peopleGeo() {
    const f = [];
    if (people) {
      (people.dots || []).forEach(([la, lo, t, recent, place]) => f.push({ type: "Feature", properties: { t: t || 0, recent: recent ? 1 : 0, ph: phase(la, lo), place: place || "" }, geometry: { type: "Point", coordinates: [lo, la] } }));
      (people.lines || []).forEach(([la1, lo1, la2, lo2, t, id]) => {
        f.push(...pieces(curveFor([lo1, la1], [lo2, la2]), { colour: WORKING, t: t || 0, id: id || "", title: "A pair working on a piece now" }));
      });
    }
    return { type: "FeatureCollection", features: f };
  }

  function label(id, filter, minzoom, maxzoom, s0, s1, caps) {
    return { id: "label-" + id, type: "symbol", source: "osm", "source-layer": "place", minzoom, maxzoom, filter,
      layout: { "text-field": ["coalesce", ["get", "name:en"], ["get", "name"]], "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], minzoom, s0, minzoom + 4, s1],
        "text-transform": caps ? "uppercase" : "none", "text-letter-spacing": caps ? 0.15 : 0.02, "text-max-width": 8 },
      paint: { "text-color": "#111", "text-halo-color": CREAM, "text-halo-width": 1.6 } };
  }

  /* OpenStreetMap detail (water, borders, rivers, roads, buildings, names), added once the map is up
     so the map still works if that service is ever down */
  function addDetail() {
    map.addSource("osm", { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: "© OpenStreetMap contributors, OpenFreeMap" });
    const under = [
      { id: "water", type: "fill", source: "osm", "source-layer": "water", minzoom: 5,
            filter: ["!=", ["get", "class"], "ocean"], paint: { "fill-color": "#f1f2f4" } },
    { id: "ocean-base", type: "fill", source: "osm", "source-layer": "water", minzoom: 5,
            filter: ["==", ["get", "class"], "ocean"], paint: { "fill-color": "#fff" } },
    { id: "ocean", type: "fill", source: "osm", "source-layer": "water", minzoom: 5,
            filter: ["==", ["get", "class"], "ocean"], paint: { "fill-pattern": "stipple" } },
          /* each zoom level adds something new: borders, water, rivers, roads, then smaller roads, paths and buildings,
             with place names arriving in order of size. Black lines only, like the scores. */
          { id: "rivers", type: "line", source: "osm", "source-layer": "waterway", minzoom: 6,
            filter: ["==", ["get", "class"], "river"], paint: { "line-color": MAPGREY, "line-width": ["interpolate", ["linear"], ["zoom"], 6, 0.4, 13, 1.4] } },
          { id: "streams", type: "line", source: "osm", "source-layer": "waterway", minzoom: 11,
            filter: ["!=", ["get", "class"], "river"], paint: { "line-color": MAPGREY, "line-width": 0.4 } },
          { id: "borders", type: "line", source: "osm", "source-layer": "boundary", minzoom: 2,
            filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
            paint: { "line-color": MAPGREY, "line-width": 0.6, "line-dasharray": [4, 3] } },
          { id: "paths", type: "line", source: "osm", "source-layer": "transportation", minzoom: 13,
            filter: ["in", ["get", "class"], ["literal", ["path", "track"]]],
            paint: { "line-color": MAPGREY, "line-width": 0.5, "line-dasharray": [2, 2] } },
          { id: "minor-roads", type: "line", source: "osm", "source-layer": "transportation", minzoom: 12,
            filter: ["in", ["get", "class"], ["literal", ["minor", "service"]]],
            paint: { "line-color": MAPGREY, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.3, 15, 0.8] } },
          { id: "mid-roads", type: "line", source: "osm", "source-layer": "transportation", minzoom: 9,
            filter: ["in", ["get", "class"], ["literal", ["secondary", "tertiary"]]],
            paint: { "line-color": MAPGREY, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.4, 15, 1] } },
          { id: "main-roads-case", type: "line", source: "osm", "source-layer": "transportation", minzoom: 5,
            filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary"]]],
            layout: { "line-join": "round" },
            paint: { "line-color": MAPGREY, "line-width": ["interpolate", ["linear"], ["zoom"], 5, 0.4, 7.9, 0.8, 8, 1.6, 10, 2.2, 15, 5] } },
          { id: "main-roads", type: "line", source: "osm", "source-layer": "transportation", minzoom: 8,
            filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary"]]],
            layout: { "line-join": "round" },
            paint: { "line-color": CREAM, "line-width": ["interpolate", ["linear"], ["zoom"], 8, 0.6, 10, 1.2, 15, 3.4] } },   /* main roads as an outlined double line, like the scores, from zoom 8 */
          { id: "buildings", type: "line", source: "osm", "source-layer": "building", minzoom: 14,
            paint: { "line-color": MAPGREY, "line-width": 0.3 } },
    ];
    under.forEach(l => map.addLayer(l, l.id === "water" || l.id === "ocean" || l.id === "ocean-base" ? "minor" : "pairing"));
    [
          label("countries", ["==", ["get", "class"], "country"], 2, 6, 11, 14, true),
          label("cities", ["==", ["get", "class"], "city"], 4, 24, 11, 15),
          label("towns", ["==", ["get", "class"], "town"], 7, 24, 11, 14),
          label("villages", ["==", ["get", "class"], "village"], 10, 24, 10, 13),
          label("hamlets", ["in", ["get", "class"], ["literal", ["hamlet", "suburb", "neighbourhood"]]], 12, 24, 10, 12)
    ].forEach(l => map.addLayer(l, "pairing"));   /* names sit under the lines and dots, so the dots stay visible */
  }

  /* the dappled sea from the scores: a tile of scattered fine grey dots, repeated across the water */
  function stipple() {
    const N = 512, c = document.createElement("canvas"); c.width = c.height = N;
    const x = c.getContext("2d"); x.fillStyle = MAPGREY;
    let a = 7;                                   /* fixed seed, so the dots don't move between visits */
    const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { x.beginPath(); x.arc(r() * N, r() * N, .95, 0, Math.PI * 2); x.fill(); }
    return x.getImageData(0, 0, N, N);
  }
  /* zoomed out, the sea is everything that isn't land (Natural Earth land, which the site already has) */
  async function lowSea() {
    const t = await fetch("data/land-50m.json").then(r => r.json());
    map.getSource("land").setData(topojson.feature(t, t.objects.land));
  }

  function buildMap() {
    map = new maplibregl.Map({
      container: "world", renderWorldCopies: false, attributionControl: false,
      cooperativeGestures: touch, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      minZoom: -1, maxZoom: 15.5,
      bounds: allBounds(),
      style: {
        version: 8,
        glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
        sources: {
          contours: {
            type: "vector", maxzoom: 15, attribution: "Heights: Terrain Tiles (Mapzen, AWS)",
            tiles: [demSource.contourProtocolUrl({
              overzoom: 1,
              thresholds: { 0: [1000, 2000], 2: [500, 1000], 4: [250, 1000], 6: [100, 500], 8: [50, 250], 10: [20, 100], 12: [10, 50] },
              contourLayer: "c", elevationKey: "ele", levelKey: "level", extent: 4096, buffer: 1
            })]
          },
          tracks: { type: "geojson", data: trackGeo() },
          flow: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          people: { type: "geojson", data: peopleGeo() },
          world: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          seabox: { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]] } } },
          land: { type: "geojson", data: { type: "FeatureCollection", features: [] } }
        },
        layers: [
          { id: "bg", type: "background", paint: { "background-color": CREAM } },   /* land is the scores' cream, sea stays white */
          { id: "sea-low-base", type: "fill", source: "seabox", maxzoom: 5, paint: { "fill-color": "#fff" } },
          { id: "sea-low", type: "fill", source: "seabox", maxzoom: 5, paint: { "fill-pattern": "stipple" } },
          { id: "land-low", type: "fill", source: "land", maxzoom: 5, paint: { "fill-color": CREAM } },
          { id: "world", type: "line", source: "world", maxzoom: 3,
            paint: { "line-color": MAPGREY, "line-width": ["case", ["get", "coast"], 0.9, 0.45] } },
          { id: "minor", type: "line", source: "contours", minzoom: 3, "source-layer": "c",
            filter: ["all", [">", ["get", "ele"], 0], ["==", ["get", "level"], 0]],
            paint: { "line-color": MAPGREY, "line-width": 0.35, "line-opacity": 0.8 } },
          { id: "major", type: "line", source: "contours", minzoom: 3, "source-layer": "c",
            filter: ["all", [">", ["get", "ele"], 0], [">=", ["get", "level"], 1]],
            paint: { "line-color": MAPGREY, "line-width": 0.6 } },
          { id: "coast", type: "line", source: "contours", minzoom: 3, "source-layer": "c",
            filter: ["==", ["get", "ele"], 0],
            paint: { "line-color": MAPGREY, "line-width": ["interpolate", ["linear"], ["zoom"], 0, 0.8, 8, 1.2] } },
          { id: "pairing", type: "line", source: "people", filter: ["==", ["geometry-type"], "LineString"],
            paint: { "line-color": ["get", "colour"], "line-width": 1.2, "line-dasharray": [7 / 1.2, 6 / 1.2] } },
          { id: "pairing-hit", type: "line", source: "people", filter: ["all", ["==", ["geometry-type"], "LineString"], ["!=", ["get", "id"], ""]],
            paint: { "line-color": "#000", "line-opacity": 0, "line-width": 14 } },
          { id: "people-halo", type: "circle", source: "people", filter: ["==", ["geometry-type"], "Point"],
            paint: { "circle-color": "#5c5c5c", "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 7, 8, 10], "circle-opacity": 0.14 } },
          { id: "people-new", type: "circle", source: "people", filter: ["==", ["geometry-type"], "Point"],
            paint: { "circle-color": "rgba(0,0,0,0)", "circle-radius": 6, "circle-stroke-color": "#5c5c5c", "circle-stroke-width": 1.2, "circle-stroke-opacity": 0 } },
          { id: "people", type: "circle", source: "people", filter: ["==", ["geometry-type"], "Point"],
            paint: { "circle-color": PA, "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3.4, 8, 4.6], "circle-opacity": 0.9, "circle-stroke-color": "#fff", "circle-stroke-width": 1.2 } },
          { id: "track-hit", type: "line", source: "tracks", filter: ["==", ["geometry-type"], "LineString"],
            paint: { "line-color": "#000", "line-opacity": 0, "line-width": 14 } },
          { id: "track", type: "line", source: "tracks", filter: ["==", ["geometry-type"], "LineString"],
            paint: { "line-color": ["get", "colour"], "line-width": 1.2 } },
          { id: "track-on", type: "line", source: "tracks", filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "id"], ""]],
            paint: { "line-color": ["get", "colour"], "line-width": 1.2 } },
          { id: "flow", type: "circle", source: "flow",
            paint: { "circle-color": "#fff", "circle-radius": 2.6, "circle-stroke-color": ["get", "colour"], "circle-stroke-width": 1.2 } },
          { id: "ends", type: "circle", source: "tracks", filter: ["==", ["geometry-type"], "Point"],
            paint: { "circle-color": ["get", "colour"], "circle-radius": 4 } }
        ]
      }
    });
    window.SMMAP = map;
    map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: "Coastlines: Natural Earth. The scores are drawn from the same map data." }), "bottom-left");
    /* the credit starts closed, as a small (i) button, so it never covers the map on a phone */
    const closeCredit = () => document.querySelectorAll("#world .maplibregl-ctrl-attrib").forEach(e => e.classList.remove("maplibregl-compact-show"));
    map.once("load", closeCredit); map.once("idle", closeCredit);
    map.on("error", e => console.warn("map:", e.error && e.error.message));
    map.on("styleimagemissing", e => { if (e.id === "stipple" && !map.hasImage("stipple")) map.addImage("stipple", stipple(), { pixelRatio: 2 }); });
    map.on("load", () => {
      mapReady = true; drawWorld();
      worldGeo().then(g => map.getSource("world").setData(g));
      lowSea().catch(() => {});
      try { addDetail(); } catch (e) { console.warn("map detail:", e); }
      pulse();
    });
    ["mousedown", "touchstart", "wheel"].forEach(ev => map.getCanvasContainer().addEventListener(ev, () => { moved = true; hideHint(); }, { once: true, passive: true }));
    const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, className: "tip", offset: 8 });
    map.on("mousemove", "pairing-hit", e => { if (map.queryRenderedFeatures(e.point, { layers: ["track-hit", "ends"] }).length) return; map.getCanvas().style.cursor = "pointer"; tip.setLngLat(e.lngLat).setText(e.features[0].properties.title).addTo(map); });
    map.on("mouseleave", "pairing-hit", () => { map.getCanvas().style.cursor = ""; tip.remove(); });
    /* hover a dot to see where it is */
    map.on("mousemove", "people", e => {
      if (map.queryRenderedFeatures(e.point, { layers: ["track-hit", "ends"] }).length) return;
      const place = e.features[0].properties.place;
      if (!place) return;
      map.getCanvas().style.cursor = "default"; tip.setLngLat(e.features[0].geometry.coordinates).setText(place).addTo(map);
    });
    map.on("mouseleave", "people", () => { map.getCanvas().style.cursor = ""; tip.remove(); });
    ["track-hit", "ends"].forEach(l => {
      map.on("mousemove", l, e => { map.getCanvas().style.cursor = "pointer"; tip.setLngLat(e.lngLat).setText(e.features[0].properties.title).addTo(map); highlight(e.features[0].properties.id); });
      map.on("mouseleave", l, () => { map.getCanvas().style.cursor = ""; tip.remove(); highlight(""); });
    });
    map.on("click", e => {
      if (picking) { picking = false; box.classList.remove("picking"); choosePlace({ lat: e.lngLat.lat, lon: e.lngLat.lng }, true); return; }
      const hit = map.queryRenderedFeatures(e.point, { layers: ["track-hit", "ends"] })[0];
      if (hit) { zoomToPair(hit.properties.id); openPublished(hit.properties.id, true); return; }
      const w = map.queryRenderedFeatures(e.point, { layers: ["pairing-hit"] })[0];
      if (w) openWorking(w.properties.id);
    });
  }

  /* the view that shows every line and dot, with a little room around them */
  function allBounds() {
    const pts = [];
    published.forEach(p => pts.push([p.a.lon, p.a.lat], [p.b.lon, p.b.lat]));
    if (people) (people.dots || []).forEach(([la, lo]) => pts.push([lo, la]));
    if (pts.length < 2) return [[-165, -56], [180, 75]];
    let w = 180, e = -180, s = 90, n = -90;
    pts.forEach(([lo, la]) => { w = Math.min(w, lo); e = Math.max(e, lo); s = Math.min(s, la); n = Math.max(n, la); });
    const px = Math.max(12, (e - w) * .08), py = Math.max(8, (n - s) * .12);
    return [[Math.max(-179, w - px), Math.max(-75, s - py)], [Math.min(179, e + px), Math.min(82, n + py)]];
  }
  function showWorld() { if (map) map.fitBounds(allBounds(), { padding: 20, duration: 900 }); }
  function zoomToPair(id) {
    const p = published.find(x => x.id === id);
    if (!p || !map) return;
    map.fitBounds([[Math.min(p.a.lon, p.b.lon), Math.min(p.a.lat, p.b.lat)], [Math.max(p.a.lon, p.b.lon), Math.max(p.a.lat, p.b.lat)]], { padding: 60, maxZoom: 9, duration: 900 });
  }
  /* the line you hover over: dots flow slowly out from each person and meet in the middle */
  let flowing = null, flowId = "";
  function highlight(id) {
    if (!map || !mapReady || !map.getLayer("track-on")) return;
    id = id || "";
    if (id === flowId) return;
    flowId = id;
    map.setFilter("track-on", ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "id"], id]]);
    if (flowing) { cancelAnimationFrame(flowing); flowing = null; }
    const src = map.getSource("flow"), pts = curves[id];
    if (!src) return;
    if (!pts) { src.setData({ type: "FeatureCollection", features: [] }); return; }
    const n = pts.length - 1, K = 10, wrap = x => ((x + 180) % 360 + 360) % 360 - 180;
    const at = f => { const x = f * n, i = Math.min(Math.floor(x), n - 1), r = x - i, p = pts[i], q = pts[i + 1]; return [wrap(p[0] + (q[0] - p[0]) * r), p[1] + (q[1] - p[1]) * r]; };
    let last = 0;
    const step = now => {
      if (now - last > 33) {
        last = now;
        const ph = still ? 0 : (now / 1000 * 0.05) % (0.5 / K), fs = [];
        for (let k = 0; k < K; k++) { const f = k / (2 * K) + ph; fs.push(f, 1 - f); }
        src.setData({ type: "FeatureCollection", features: fs.map(f => ({ type: "Feature", properties: { colour: FINISHED }, geometry: { type: "Point", coordinates: at(f) } })) });
      }
      if (!still) flowing = requestAnimationFrame(step);
    };
    flowing = requestAnimationFrame(step);
  }
  const touch = matchMedia("(pointer: coarse)").matches;
  let hintTimer = null, moved = false;
  function hideHint() {
    const h = $("maphint"); if (!h || h.classList.contains("gone") || picking) return;
    clearTimeout(hintTimer); hintTimer = setTimeout(() => h.classList.add("gone"), 2500);
    try { localStorage.setItem("smHint", "1"); } catch (e) {}
  }
  function setHint() {
    let seen = false; try { seen = localStorage.getItem("smHint") === "1"; } catch (e) {}
    $("maphint").textContent = touch ? "Drag with two fingers to move, and pinch to zoom. More detail appears as you zoom in."
      : "Drag to move, and scroll to zoom in and out. More detail appears as you zoom in.";
    if (seen) $("maphint").classList.add("gone");
  }
  function toggleFull() {
    const fr = document.querySelector(".worldframe"), on = !fr.classList.contains("full");
    fr.classList.toggle("full", on); document.body.classList.toggle("mapfull", on);
    $("zfull").setAttribute("aria-label", on ? "Close full screen" : "Full screen map");
    $("zfull").innerHTML = on ? `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M8 3v5H3M17 8h-5V3M12 17v-5h5M3 12h5v5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`
      : `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 8V3h5M12 3h5v5M17 12v5h-5M8 17H3v-5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
    if (map) setTimeout(() => map.resize(), 30);
  }
  /* the count stays hidden while the project is small, so early sign ups never see a near empty number */
  const COUNT_FROM = { people: 20, countries: 5 };
  function showCount() {
    const el = $("mapcount");
    const n = people && people.people, c = people && people.countries;
    if (!(n >= COUNT_FROM.people || c >= COUNT_FROM.countries)) { el.hidden = true; return; }
    el.textContent = c ? `${n} ${n === 1 ? "person" : "people"} in ${c} ${c === 1 ? "country" : "countries"} have signed up so far.`
      : `${n} people have signed up so far.`;
    el.hidden = false;
  }

  /* 5: a slow ring round everyone who has signed up */
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function pulse() {
    if (!map.getLayer("people-new")) return;
    if (still) { map.setPaintProperty("people-new", "circle-radius", 9); map.setPaintProperty("people-new", "circle-stroke-opacity", 0.45); return; }
    let last = 0;
    const step = now => {
      if (now - last > 40) {
        last = now;
        const f = (now % 2400) / 2400, g = ["%", ["+", ["coalesce", ["get", "ph"], 0], f], 1];
        map.setPaintProperty("people-new", "circle-radius", ["+", 5, ["*", 13, g]]);
        map.setPaintProperty("people-new", "circle-stroke-opacity", ["*", 0.6, ["-", 1, g]]);
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* 4: replay the map in date order. Sign ups appear, then the faint lines of pairs at work, then the published pieces */
  const TIMED = ["people-halo", "people-new", "people", "pairing", "pairing-hit", "track-hit", "track", "ends"];
  const baseFilter = {};
  let playing = null;
  function timeFilter(id, t) {
    if (!(id in baseFilter)) baseFilter[id] = map.getFilter(id);
    const b = baseFilter[id];
    return t == null ? b : ["all", b, ["<=", ["coalesce", ["get", "t"], 0], t]];
  }
  function setTime(t) { TIMED.forEach(id => map.getLayer(id) && map.setFilter(id, timeFilter(id, t))); }
  function stopPlay() {
    if (!playing) return;
    cancelAnimationFrame(playing); playing = null; setTime(null);
    $("playdate").hidden = true; $("zplay").classList.remove("on");
    $("zplay").setAttribute("aria-label", "Watch it unfold"); $("zplay").title = "Watch it unfold";
  }
  function play() {
    if (!map || !mapReady) return;
    if (playing) { stopPlay(); return; }
    const ts = [];
    [trackGeo(), peopleGeo()].forEach(g => g.features.forEach(f => { const t = f.properties.t; if (t) ts.push(t); }));
    if (!ts.length) return;
    /* from 1 December 2026, one day at a time */
    const lo = day("2026-12-01T00:00:00Z"), hi = Math.max(lo, ...ts), days = hi - lo + 1;
    const dur = Math.min(14000, Math.max(6000, days * 500));
    if (!moved) map.fitBounds(allBounds(), { padding: 20, duration: 0 });
    const el = $("playdate"); el.hidden = false;
    $("zplay").classList.add("on"); $("zplay").setAttribute("aria-label", "Stop"); $("zplay").title = "Stop";
    const fmt = { format: d => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) };
    let start = null, shown = "";
    const step = now => {
      if (start == null) start = now;
      const f = Math.min((now - start) / dur, 1), t = lo + Math.min(days - 1, Math.floor(days * f));
      const label = fmt.format(new Date(t * 864e5));
      if (label !== shown) { setTime(t); el.textContent = label; shown = label; }
      if (f < 1) playing = requestAnimationFrame(step);
      else { playing = requestAnimationFrame(() => setTimeout(stopPlay, 1600)); }
    };
    setTime(lo);
    playing = requestAnimationFrame(step);
  }

  /* refresh the tracks and the sign up pin */
  function drawWorld() {
    if (!map || !mapReady) return;
    map.getSource("tracks").setData(trackGeo());
    map.getSource("people").setData(peopleGeo());
    if (pinMarker) { pinMarker.remove(); pinMarker = null; }
    if (pin) {
      const el = document.createElement("div"); el.className = "pin";
      el.title = "Drag to move";
      pinMarker = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([pin.lon, pin.lat]).addTo(map);
      pinMarker.on("dragend", () => { const ll = pinMarker.getLngLat(); choosePlace({ lat: ll.lat, lon: ll.lng }, true); });
    }
    $("pinhint").hidden = !pin;
    $("pickMap").textContent = pin ? "pick a different spot on the map" : "pick a spot on the map";
  }

  function renderTrackList() {
    const ul = $("tracks");
    if (!published.length) { ul.innerHTML = `<li class="muted">The first pieces will appear here once they are published.</li>`; return; }
    if (showingExamples || DEMO) $("examples").hidden = false;
    ul.innerHTML = published.slice().reverse().map(p =>
      `<li><button data-id="${esc(p.id)}"><span class="t">${esc(p.track.title)}</span><span class="pl"><i style="color:${PA}">${esc(p.a.place)}</i> to <i style="color:${PB}">${esc(p.b.place)}</i></span></button></li>`).join("");
    ul.querySelectorAll("button").forEach(b => {
      b.onclick = () => { zoomToPair(b.dataset.id); openPublished(b.dataset.id, true); };
      b.onmouseenter = b.onfocus = () => highlight(b.dataset.id);
      b.onmouseleave = b.onblur = () => highlight("");
    });
  }

  /* ---------- the score ---------- */
  function player(track) {
    if (!track) return "";
    const m = String(track.bandcamp || "");
    const album = (m.match(/album=(\d+)/) || [])[1], tr = (m.match(/track=(\d+)/) || [])[1];
    let h = `<div class="ptitle">${esc(track.title || "")}</div>`;
    if (album || tr) {
      const src = `https://bandcamp.com/EmbeddedPlayer/${album ? "album=" + album + "/" : ""}size=small/bgcol=ffffff/linkcol=2433d6/${tr ? "track=" + tr + "/" : ""}transparent=true/`;
      h += `<iframe title="Play ${esc(track.title || "track")}" src="${esc(src)}" seamless></iframe>`;
    } else if (/^https?:\/\//.test(track.audio || "")) {
      h += `<audio controls preload="none" src="${esc(track.audio)}"></audio>`;
    }
    h += `<a class="album" href="${esc(C.BANDCAMP_ALBUM_URL)}" target="_blank" rel="noopener">${esc(C.BANDCAMP_ALBUM_NAME)} on Bandcamp</a>`;
    return h;
  }

  /* the U001 typeface travels inside every saved or copied score, so it never falls back to another font */
  let fontCss = "";
  async function withFont(svg) {
    if (!fontCss) {
      const b64 = async u => { const b = new Uint8Array(await fetch(u).then(r => r.arrayBuffer())); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); };
      const [reg, bol] = await Promise.all([b64("fonts/u001-reg.woff2"), b64("fonts/u001-bol.woff2")]);
      fontCss = `@font-face{font-family:"U001";src:url(data:font/woff2;base64,${reg}) format("woff2");font-weight:100 499}@font-face{font-family:"U001";src:url(data:font/woff2;base64,${bol}) format("woff2");font-weight:500 900}`;
    }
    return svg.replace(/^<svg([^>]*)>/, `<svg$1><style>${fontCss}</style>`);
  }

  async function showScore(pair, opts) {
    const sec = $("score"), sheet = $("sheet");
    sec.hidden = false;
    $("scoreTitle").innerHTML = `<span style="color:${PA}">${esc(pair.a.place)}</span> to <span style="color:${PB}">${esc(pair.b.place)}</span>`;
    $("scoreSub").textContent = pair.working ? "Working on a piece now" : `${pair.a.name} and ${pair.b.name}`;
    sheet.innerHTML = `<div class="loading" id="sload">Drawing the score</div>`;
    $("playerBelow").innerHTML = ""; $("readings").innerHTML = ""; $("private").innerHTML = "";
    if (opts && opts.scroll) sec.scrollIntoView({ behavior: "smooth" });
    try {
      if (!L50) { const t = await fetch("data/land-50m.json").then(r => r.json()); L50 = fixWinding(topojson.feature(t, t.objects.land)); }
      const status = s => { const el = $("sload"); if (el) el.textContent = s; };
      const [DA, DB] = await Promise.all([placeData(pair.a, status), placeData(pair.b, status)]);
      const sc = makeScore(pair.a, pair.b, DA, DB, pair.issued, pair.id.replace(/\W/g, ""));
      sheet.innerHTML = sc.svg;
      const showPlayer = pair.status === "published" && pair.track && !pair.example;
      if (pair.working) $("playerBelow").innerHTML = `<p class="muted small">${pair.example ? "This is an example of a pair still working on a piece." : "This pair is still working on their piece."} The music appears here once it's finished.</p>`;
      else if (pair.example) $("playerBelow").innerHTML = `<p class="muted small">This is an example, so there's no audio yet.</p>`;
      if (showPlayer) {
        const P = sc.panel, ov = document.createElement("div");
        ov.className = "player";
        ov.style.left = ((P.x + 16) / 10) + "%"; ov.style.width = ((P.w - 32) / 10) + "%";
        ov.style.top = (P.y / 7.07) + "%";
        ov.innerHTML = player(pair.track);
        sheet.appendChild(ov);
        $("playerBelow").innerHTML = player(pair.track);
      }
      $("readings").innerHTML = sc.readings.map(([a, v, n]) => `<tr><td>${esc(a)}<small>${esc(n)}</small></td><td>${esc(v)}</td></tr>`).join("");
      $("copyLink").hidden = pair.private || pair.example || pair.status !== "published";
      $("copyLink").onclick = async e => { try { await navigator.clipboard.writeText((C.SITE_URL || location.origin + "/") + "?p=" + encodeURIComponent(pair.id)); e.target.textContent = "Link copied"; } catch (_) { e.target.textContent = "Copy not allowed"; } };
      $("copySvg").onclick = async e => { try { await navigator.clipboard.writeText(await withFont(sc.svg)); e.target.textContent = "Copied"; } catch (_) { e.target.textContent = "Copy not allowed"; } };
      $("downloadPng").onclick = async e => { e.target.textContent = "Preparing…"; try { await downloadPng(await withFont(sc.svg), `sound-maps-${pair.a.place}-${pair.b.place}.png`.replace(/\s+/g, "-").toLowerCase()); } finally { e.target.textContent = "Download score (PNG)"; } };
      $("downloadSvg").onclick = async () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([await withFont(sc.svg)], { type: "image/svg+xml" }));
        a.download = `sound-maps-${pair.a.place}-${pair.b.place}.svg`.replace(/\s+/g, "-").toLowerCase();
        a.click();
      };
    } catch (e) {
      sheet.innerHTML = `<div class="loading">The map data could not be loaded just now. Please try again in a few minutes.</div>`;
    }
  }

  /* scores in the same order as the list: newest first */
  const ordered = () => published.slice().reverse();
  function step(d) {
    const list = ordered();
    if (!list.length) return;
    current = (current + d + list.length) % list.length;
    openPublished(list[current].id, false);
  }
  function openPublished(id, scroll, keepUrl) {
    const list = ordered(), i = list.findIndex(x => x.id === id);
    const p = list[i];
    if (!p) return;
    current = i;
    $("scoreNav").hidden = list.length < 2;
    $("scount").textContent = `${i + 1} of ${list.length}`;
    if (!keepUrl) history.replaceState(null, "", "?p=" + encodeURIComponent(id));
    showScore(p, { scroll });
  }

  /* ---------- the score of a pair still working: places only, no names or music yet ---------- */
  async function openWorking(id) {
    if (!id) return;
    $("scoreNav").hidden = true;
    let p;
    {
      $("score").hidden = false; $("sheet").innerHTML = `<div class="loading">Finding the pair</div>`;
      try { p = await apiGet({ action: "working", id }); } catch (e) { p = { error: "Couldn't load that pair. Try again in a moment." }; }
      if (!p || p.error) { $("sheet").innerHTML = `<div class="loading">${esc((p && p.error) || "")}</div>`; return; }
      p.working = true;
    }
    history.replaceState(null, "", location.pathname);
    await showScore(p, { scroll: true });
  }

  /* ---------- private score page for a pair ---------- */
  async function openPrivate(token) {
    $("intro").hidden = true;
    $("scoreNav").hidden = true;
    if (DEMO) {
      const p = demoPublished()[3];
      p.status = "issued"; p.private = true;
      await showScore(p, { scroll: true });
      privateForm(p, token);
      return;
    }
    const p = await apiGet({ action: "pair", t: token });
    if (p.error) { $("score").hidden = false; $("sheet").innerHTML = `<div class="loading">${esc(p.error)}</div>`; return; }
    await showScore(p, { scroll: true });
    privateForm(p, token);
  }

  function privateForm(p, token) {
    const done = p.submitted;
    if (p.split) { $("private").innerHTML = `<p class="note">This pairing has been replaced. Check your email for your new score.</p>`; return; }
    $("private").innerHTML = p.status === "published" ? `<p class="note">Your track is published and on the map. Thanks for taking part.</p>` : `
      <p class="note">Only the two of you can see this page until your track is published.${p.due ? ` Pieces are due ${esc(p.due)}.` : ""}</p>
      ${done ? `<p class="note">Received: <b>${esc(done.title)}</b>. If anything changes, just send it again.</p>` : ""}
      <form id="submitForm">
        <h3>Send your track</h3>
        <label for="stitle">Title</label><input id="stitle" required maxlength="100" value="${done ? esc(done.title) : ""}">
        <label for="slink">Link to the audio file. Google Drive is best, or any link that won't expire (Dropbox, Nextcloud). WeTransfer links expire after a week, so please avoid them</label><input id="slink" type="url" required placeholder="https://">
        <label for="sreflect">In a sentence or two, what was it like making this together? (optional)</label><textarea id="sreflect" rows="3" maxlength="600"></textarea>
        <label class="check"><input type="checkbox" id="squote"> You can quote this, with our names</label>
        <label class="check"><input type="checkbox" id="sown" required> The piece is our own work, with no samples or recordings we don't have permission to use</label>
        <label for="snote">Anything else we should know (optional)</label><textarea id="snote" rows="2" maxlength="1000"></textarea>
        <button class="primary" type="submit">Send</button><span id="smsg" class="muted"></span>
      </form>`;
    const f = $("submitForm");
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      $("smsg").textContent = " Sending…";
      if (DEMO) { $("smsg").textContent = " Demo mode: nothing was sent."; return; }
      const r = await apiPost({ action: "submit", t: token, title: $("stitle").value, link: $("slink").value, note: $("snote").value, reflection: $("sreflect").value, quote: $("squote").checked, own: $("sown").checked });
      $("smsg").textContent = r.ok ? " Thanks. We'll be in touch when the album comes together in February." : " " + (r.error || "Something went wrong");
    };
  }

  /* ---------- the one-click yes from the email sent when an invited friend hasn't answered ---------- */
  async function newPartner(n) {
    const box = $("round");
    box.innerHTML = "Saving…";
    let ok = DEMO;
    if (!DEMO) { try { ok = (await apiPost({ action: "newpartner", n })).ok; } catch (e) { ok = false; } }
    box.innerHTML = ok ? "Thanks. We'll pair you with someone new and email you your score." : "Sorry, that link didn't work. Just reply to the email instead.";
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- the one-click check in from the week one email ---------- */
  async function checkIn(t, w, s) {
    const box = $("round");
    box.innerHTML = "Saving…";
    let ok = DEMO;
    if (!DEMO) { try { ok = (await apiPost({ action: "checkin", t, w, s })).ok; } catch (e) { ok = false; } }
    box.innerHTML = !ok ? "Sorry, that link didn't work. Just reply to the email instead."
      : s === "silent" ? "Thanks for letting us know. If your partner doesn't answer in the next week, we'll pair you with someone new and email you a new score."
      : "Great, thanks. Good luck with the piece.";
    /* two optional questions, for what we learn about working at a distance */
    if (ok && !DEMO) {
      box.insertAdjacentHTML("beforeend", `<form id="cform" class="qwrap" style="margin-top:14px">
        <fieldset style="border:0;padding:0;margin:0 0 14px"><legend>Roughly how many times have you been in touch so far?</legend>
        ${["Not yet", "1 or 2", "3 to 5", "6 or more"].map(o => `<label class="check"><input type="radio" name="contact" value="${o}"> ${o}</label>`).join("")}</fieldset>
        <label for="chelp">What's helping, or getting in the way? (one line)</label><input id="chelp" maxlength="300" style="width:100%;box-sizing:border-box">
        <button type="submit">Send</button> <span id="cmsg" class="muted"></span></form>`);
      $("cform").onsubmit = async ev => {
        ev.preventDefault();
        const c = (document.querySelector('#cform input[name="contact"]:checked') || {}).value || "";
        try { const r = await apiPost({ action: "checkin", t, w, s, contact: c, helping: $("chelp").value }); $("cform").innerHTML = r.ok ? "Thanks." : (r.error || "Something went wrong"); }
        catch (e) { $("cmsg").textContent = "Something went wrong."; }
      };
    }
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- sign up ---------- */
  function choosePlace(pl, fromMap) {
    pin = { lat: +pl.lat, lon: +pl.lon, name: pl.name || "" };
    $("splace").value = pin.name || `${pin.lat.toFixed(3)}, ${pin.lon.toFixed(3)}`;
    $("results").innerHTML = "";
    drawWorld();
    previewScore();
    if (fromMap) {
      /* zoom in on a pin dropped on the wide map, so it can be dragged to the exact spot */
      if (map && map.getZoom() < 8) map.flyTo({ center: [pin.lon, pin.lat], zoom: 9, duration: 1200 });
      setHint();
      fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=12&lat=${pin.lat}&lon=${pin.lon}`)
        .then(r => r.json()).then(j => {
          const a = j.address || {}, n = a.city || a.town || a.village || a.hamlet || a.suburb || a.county || a.state;
          if (n) { pin.name = n; $("splace").value = n; previewScore(); }
        }).catch(() => {});
    }
  }

  /* ---------- your score, as soon as you choose your place: your map with Cornwall standing in for your partner,
     the same way the score images in our emails are made. Drawing it also saves your map, so your real score opens quickly ---------- */
  const CORNWALL = [{ lat: 50.115, lon: -5.539 }, { lat: 50.098, lon: -5.156 }];   /* Penzance prom, and the Helford */
  const snap2 = v => Math.round(Math.round(v / 0.01) * 0.01 * 1000) / 1000;   /* about 1 km, as the sheet keeps it */
  let previewOf = "", previewRun = 0, previewSvg = "";
  const cornwallFor = key => CORNWALL[rng(hashStr("cornwall|" + key))() < .5 ? 0 : 1];
  function warmCornwall() { CORNWALL.forEach(c => placeData({ place: "Cornwall", lat: c.lat, lon: c.lon }).catch(() => {})); }
  async function previewScore() {
    if (!pin) return;
    const lat = snap2(pin.lat), lon = snap2(pin.lon), key = lat.toFixed(3) + "," + lon.toFixed(3);
    const place = ($("splace").value || pin.name || "").trim();
    const name = $("sname").value.trim().split(/\s+/)[0] || "You";
    if (!place || /^[-+\d.,\s°NSEW]+$/i.test(place)) return;     /* wait for a place name people can read */
    if (previewOf === key + "|" + place + "|" + name) return;   /* nothing new to draw */
    previewOf = key + "|" + place + "|" + name;
    const run = ++previewRun, box = $("spreview");
    box.hidden = false;
    box.innerHTML = `<p class="muted small" id="sprevmsg">Drawing a score from ${esc(place)}…</p>`;
    const status = s => { const el = $("sprevmsg"); if (el && run === previewRun) el.textContent = s; };
    try {
      if (!L50) { const t = await fetch("data/land-50m.json").then(r => r.json()); L50 = fixWinding(topojson.feature(t, t.objects.land)); }
      const c = cornwallFor(key);
      const A = { name, place, lat, lon }, B = { name: "Dyski", place: "Cornwall", lat: c.lat, lon: c.lon };
      const [DA, DB] = await Promise.all([placeData(A, status), placeData({ place: "Cornwall", lat: c.lat, lon: c.lon })]);
      if (run !== previewRun) return;                           /* they chose somewhere else meanwhile */
      const sc = makeScore(A, B, DA, DB, "2027-01-04T12:00:00Z", "preview");
      previewSvg = sc.svg;
      box.innerHTML = `<button type="button" class="prevsheet" id="sprevopen" aria-label="Open your score preview full size">${sc.svg}</button>
        <p class="muted small">This is ${esc(place)} with Cornwall. Tap it to see it full size. Your real score is drawn on Monday 4 January, with your collaborator's place instead of Cornwall.</p>`;
      $("sprevopen").onclick = async () => {
        const w = window.open("", "_blank");
        const url = URL.createObjectURL(new Blob([await withFont(previewSvg)], { type: "image/svg+xml" }));
        if (w) w.location = url; else location.href = url;
      };
    } catch (e) {
      if (run === previewRun) { previewOf = ""; box.innerHTML = `<p class="muted small">The map for your score couldn't be drawn just now. You can still sign up, and we'll draw it before 4 January.</p>`; }
    }
  }

  async function searchPlace() {
    const q = $("sq").value.trim();
    if (!q) return;
    $("results").innerHTML = `<li class="muted">Searching…</li>`;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`).then(r => r.json());
      if (!r.length) { $("results").innerHTML = `<li class="muted">Nothing found. Try a nearby town, or click the map.</li>`; return; }
      $("results").innerHTML = r.map((x, i) => `<li><button type="button" data-i="${i}">${esc(x.display_name)}</button></li>`).join("");
      $("results").querySelectorAll("button").forEach(b => b.onclick = () => {
        const x = r[+b.dataset.i];
        choosePlace({ lat: x.lat, lon: x.lon, name: x.name || x.display_name.split(",")[0] });
      });
    } catch (e) { $("results").innerHTML = `<li class="muted">Search is not available just now. Click the map instead.</li>`; }
  }

  async function submitSignup(e) {
    e.preventDefault();
    const msg = $("signmsg");
    msg.className = "muted";
    if (!pin) { msg.textContent = "Please choose your location."; return; }
    /* a pin dropped where no town name was found leaves only numbers in the box: ask for a name people can read */
    const place = ($("splace").value || pin.name || "").trim();
    if (!place || /^[-+\d.,\s°NSEW]+$/i.test(place)) { msg.textContent = "Please type the name of your place, as it will appear on the map."; $("splace").focus(); return; }
    const friend = (document.querySelector('input[name="schoice"]:checked') || {}).value === "friend";
    if (friend && (!$("sfname").value.trim() || !$("sfemail").value.trim())) { msg.textContent = "Please give your friend's name and email."; $("sfname").focus(); return; }
    const body = { action: "signup", name: $("sname").value, email: $("semail").value, place, mapName: pin.name || "", lat: pin.lat, lon: pin.lon, collabs: +$("scollabs").value, student: $("sstudent").checked, study: $("sstudy").value, why: $("swhy").value, social: $("ssocial").value, via: VIA, consent: $("sconsent").checked, adult: $("sadult").checked, list: $("slist").checked,
      choice: friend ? "friend" : "", friendName: friend ? $("sfname").value : "", friendEmail: friend ? $("sfemail").value : "", friendNote: friend ? $("sfnote").value : "" };
    msg.className = "muted"; msg.textContent = "Sending…";
    if (DEMO) { msg.textContent = "Demo mode: this would add you to the Sheet and send a confirmation email."; return; }
    try {
      const r = await apiPost(body);
      const fname = $("sfname").value.trim().split(/\s+/)[0];
      msg.textContent = !r.ok ? (r.error || "Something went wrong")
        : r.already ? (!friend ? "You're already signed up. We'll be in touch."
          : r.invited && !r.again ? `You're already signed up, and your invitation is on its way to ${fname}. When they say yes, your shared score is made straight away and you'll both get it by email.`
          : "You've already invited a friend. If you'd like to change that, email hello@dyski.co.")
        : r.invited && !r.again ? `You're signed up, and your invitation is on its way to ${fname}. When they say yes, your shared score is made straight away and you'll both get it by email.`
        : "You're signed up. Check your email for a confirmation.";
      if (r.ok) {
        const said = msg.textContent;
        msg.className = "okbox"; msg.innerHTML = `<span>${esc(said)}</span>`;
        msg.scrollIntoView({ behavior: "smooth", block: "center" });
        $("signupForm").reset();
        $("spreview").hidden = true; $("spreview").innerHTML = ""; previewOf = "";
        /* draw and save their place's map now, while they read this, so their score opens quickly once they're paired */
        const snap = v => Math.round(Math.round(v / 0.01) * 0.01 * 1000) / 1000;
        if (!r.already) placeData({ place, lat: snap(pin.lat), lon: snap(pin.lon) }).catch(() => {});
        /* straight after signing up: the pairing questions, under the thank you */
        if (r.key && window.DuetsQuestions) {
          const q = document.createElement("div");
          q.className = "qwrap"; q.id = "afterSignup";
          /* after the sign up form, never inside it: a form inside a form is dropped by the browser, and Send answers would then send the sign up form */
          $("signupForm").insertAdjacentElement("afterend", q);
          window.DuetsQuestions.render(q, r.key, "You're signed up. Now four quick questions.");
        }
      }
    } catch (err) { msg.textContent = "Something went wrong. Please try again."; }
  }

  /* ---------- start ---------- */
  async function start() {
    if (DEMO) $("demo").hidden = false;
    const showRound = R => { if (R) $("round").innerHTML = `<span class="pair" aria-hidden="true"><svg viewBox="0 0 22 100" preserveAspectRatio="none"><defs><linearGradient id="ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2433d6"/><stop offset="1" stop-color="#e8650a"/></linearGradient></defs><path d="M11 0C2 30 20 70 11 100" fill="none" stroke="url(#ab)" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/></svg><i class="a"></i><i class="b"></i></span><span>Sign up by Sunday 3 January.</span> On ${esc(R.firstPairs)} we pair everyone and send out the scores, and each pair has until 1 February to make their piece, taking as little or as much time as they like.`; };
    showRound(C.ROUND);
    /* the dates and wording come from the Settings tab in the Sheet, so they only need changing there */
    if (!DEMO && !new URLSearchParams(location.search).get("c") && !new URLSearchParams(location.search).get("n")) apiGet({ action: "round" }).then(r => { if (r && r.launch && r.firstPairs) showRound(r); }).catch(() => {});
    $("openSignup").onclick = e => { e.preventDefault(); $("takepart").scrollIntoView({ behavior: "smooth" }); setTimeout(() => $("sname").focus({ preventScroll: true }), 500); };
    /* the preview: Cornwall's maps are fetched as soon as someone starts choosing a place, so their score appears sooner */
    ["sq", "pickMap", "openSignup"].forEach(id => $(id).addEventListener(id === "sq" ? "focus" : "click", warmCornwall, { once: true }));
    $("splace").addEventListener("change", previewScore);
    /* a pin with no town name leaves only numbers in the box: clicking into it selects them, so typing replaces them */
    $("splace").addEventListener("focus", e => { if (/^[-+\d.,\s°NSEW]+$/i.test(e.target.value)) e.target.select(); });
    $("sname").addEventListener("change", () => { if (!$("spreview").hidden) previewScore(); });
    $("pickMap").onclick = () => {
      picking = true; box.classList.add("picking");
      const h = $("maphint"); clearTimeout(hintTimer); h.classList.remove("gone");
      h.textContent = (touch ? "Tap" : "Click") + " your place on the map. Zoom in first for a closer spot. You can drag the cross afterwards.";
      $("worldbox").scrollIntoView({ behavior: "smooth", block: "center" });
    };
    $("sprev").onclick = () => step(-1);
    $("snext").onclick = () => step(1);
    document.addEventListener("keydown", e => {
      if ($("score").hidden || $("scoreNav").hidden || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
    $("sfind").onclick = searchPlace;
    $("sq").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); searchPlace(); } });
    $("signupForm").onsubmit = submitSignup;
    $("sstudent").onchange = () => { $("studybox").hidden = !$("sstudent").checked; };
    $("zin").onclick = () => { moved = true; map && map.zoomIn(); };
    $("zout").onclick = () => { moved = true; map && map.zoomOut(); };
    $("zworld").onclick = showWorld;
    $("zfull").onclick = toggleFull;
    $("zplay").onclick = () => { moved = true; play(); };
    document.addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("mapfull")) toggleFull(); });
    setHint();
    demoPlaces = await fetch("data/demo/places.json").then(r => r.json());
    try { published = DEMO ? demoPublished() : (await apiGet({ action: "published" })).pairs || []; } catch (e) { published = []; }
    /* until the first real pieces are published, show four examples so people can see how it works */
    if (!published.length) { published = demoPublished(); showingExamples = true; }
    buildMap();
    /* sign ups and pairs at work arrive a moment later; refit the view if nobody has moved the map yet */
    if (!DEMO) apiGet({ action: "map" }).then(r => {
      if (!r || r.error || !r.dots) return;
      people = r; showCount();
      const go = () => { drawWorld(); if (!moved) map.fitBounds(allBounds(), { padding: 20, duration: 0 }); };
      mapReady ? go() : map.once("load", go);
    }).catch(() => {});
    renderTrackList();
    const q = new URLSearchParams(location.search);
    if (q.get("c")) checkIn(q.get("c"), q.get("w"), q.get("s"));
    else if (q.get("n")) newPartner(q.get("n"));
    else if (q.get("t")) openPrivate(q.get("t"));
    else if (q.get("p")) openPublished(q.get("p"), true);
    /* the page always shows a score under the map: the newest piece, or the first example */
    if (!q.get("t") && !q.get("p") && ordered().length) openPublished(ordered()[0].id, false, true);
  }
  start();
})();
