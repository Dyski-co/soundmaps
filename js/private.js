/* Dyski Sound Maps: the private page for one pair, from the link in their score email.
   A page of its own, kept apart from the main site, with the score, how to work with it and the form to send the piece. */
(function () {
  const C = window.SOUNDMAPS, $ = id => document.getElementById(id);
  const TOKEN = (new URLSearchParams(location.search).get("t") || "").trim();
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

  function sendForm(p) {
    const done = p.submitted;
    if (p.split) { $("private").innerHTML = `<p class="note">This pairing has been replaced. Check your email for your new score.</p>`; return; }
    if (p.status === "published") { $("private").innerHTML = `<p class="note">Your piece is published and on the map. Thanks for taking part.</p>`; return; }
    $("private").innerHTML = `
      ${p.due ? `<p class="note">Your piece is due ${esc(p.due)}.</p>` : ""}
      ${done ? `<p class="note">Received: <b>${esc(done.title)}</b>. If anything changes, just send it again.</p>` : ""}
      <form id="submitForm">
        <label for="stitle">Title</label><input id="stitle" required maxlength="100" value="${done ? esc(done.title) : ""}">
        <label for="slink">Link to the audio file. Google Drive is best, or any link that won't expire (Dropbox, Nextcloud). WeTransfer links expire after a week, so please avoid them</label><input id="slink" type="url" required placeholder="https://">
        <label for="sreflect">In a sentence or two, what was it like making this together? (optional)</label><textarea id="sreflect" rows="3" maxlength="600"></textarea>
        <label class="check"><input type="checkbox" id="squote"> You can quote this, with our names</label>
        <label class="check"><input type="checkbox" id="sown" required> The piece is our own work, with no samples or recordings we don't have permission to use</label>
        <label for="snote">Anything else we should know (optional)</label><textarea id="snote" rows="2" maxlength="1000"></textarea>
        <button class="primary" type="submit">Send</button><span id="smsg" class="muted"></span>
      </form>`;
    $("submitForm").onsubmit = async e => {
      e.preventDefault();
      $("smsg").textContent = " Sending…";
      try {
        const r = await apiPost({ action: "submit", t: TOKEN, title: $("stitle").value, link: $("slink").value, note: $("snote").value, reflection: $("sreflect").value, quote: $("squote").checked, own: $("sown").checked });
        $("smsg").textContent = r.ok ? " Thanks. We'll be in touch when the album comes together in February." : " " + (r.error || "Something went wrong");
      } catch (err) { $("smsg").textContent = " Something went wrong. Please try again."; }
    };
  }

  async function start() {
    let p = null;
    try { if (/^[A-Za-z0-9]{8,64}$/.test(TOKEN)) p = await apiGet({ action: "pair", t: TOKEN }); } catch (e) { p = null; }
    $("pvload").hidden = true;
    if (!p || p.error || !p.a || !p.b) { $("bad").hidden = false; return; }
    $("mine").hidden = false;
    document.title = `${p.a.place} to ${p.b.place} · Sound Maps | Duets · Dyski`;
    $("scoreTitle").innerHTML = `<span style="color:${PA}">${esc(p.a.place)}</span> to <span style="color:${PB}">${esc(p.b.place)}</span>`;
    $("scoreSub").textContent = `${p.a.name} and ${p.b.name}`;
    sendForm(p);
    try {
      await land();
      const status = s => { const el = $("sload"); if (el) el.textContent = s; };
      const [DA, DB] = await Promise.all([placeData(p.a, status), placeData(p.b, status)]);
      const sc = makeScore(p.a, p.b, DA, DB, p.issued, String(p.id).replace(/\W/g, ""));
      $("sheet").innerHTML = sc.svg;
      $("readings").innerHTML = sc.readings.map(([a, v, n]) => `<tr><td>${esc(a)}<small>${esc(n)}</small></td><td>${esc(v)}</td></tr>`).join("");
      $("copySvg").onclick = async e => { try { await navigator.clipboard.writeText(await withFont(sc.svg)); e.target.textContent = "Copied"; } catch (_) { e.target.textContent = "Copy not allowed"; } };
      $("downloadPng").onclick = async e => { e.target.textContent = "Preparing…"; try { await downloadPng(await withFont(sc.svg), `sound-maps-${p.a.place}-${p.b.place}.png`.replace(/\s+/g, "-").toLowerCase()); } finally { e.target.textContent = "Download score (PNG)"; } };
      $("downloadSvg").onclick = async () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([await withFont(sc.svg)], { type: "image/svg+xml" }));
        a.download = `sound-maps-${p.a.place}-${p.b.place}.svg`.replace(/\s+/g, "-").toLowerCase();
        a.click();
      };
    } catch (e) {
      $("sheet").innerHTML = `<div class="loading">The map could not be drawn just now. Please try again in a few minutes.</div>`;
    }
  }
  start();
})();
