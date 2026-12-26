/* Dyski Sound Maps: the private page for Dyski alumni, and the invitation page for a friend they invite.
   An alumnus's link carries a code. Their details are kept encrypted in data/alumni-data.json, and only
   their code can open them, so the file says nothing to anyone else. */
(function () {
  const C = window.SOUNDMAPS, $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search), CODE = (q.get("a") || "").trim(), INVITE = (q.get("i") || "").trim();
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
  const snap = v => Math.round(Math.round(v / 0.01) * 0.01 * 1000) / 1000;
  const first = n => String(n || "").trim().split(/\s+/)[0];

  /* ---------- opening an alumnus's details with their code ---------- */
  async function sha(s) { return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))); }
  async function openAlumnus(code) {
    if (!/^[A-Za-z0-9]{10}$/.test(code)) return null;
    const id = Array.from(await sha("id|" + code)).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
    const all = await fetch("data/alumni-data.json?v=17").then(r => r.json());
    if (!all[id]) return null;
    const raw = Uint8Array.from(atob(all[id]), c => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", await sha("dyski alumni|" + code), "AES-GCM", false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12));
    return JSON.parse(new TextDecoder().decode(plain));
  }

  /* ---------- searching for a town ---------- */
  function finder(qid, bid, rid, pid, onPick) {
    const go = async () => {
      const text = $(qid).value.trim();
      if (!text) return;
      $(rid).innerHTML = `<li class="muted">Searching…</li>`;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(text)}`).then(r => r.json());
        if (!r.length) { $(rid).innerHTML = `<li class="muted">Nothing found. Try a nearby town.</li>`; return; }
        $(rid).innerHTML = r.map((x, i) => `<li><button type="button" data-i="${i}">${esc(x.display_name)}</button></li>`).join("");
        $(rid).querySelectorAll("button").forEach(b => b.onclick = () => {
          const x = r[+b.dataset.i], name = x.name || x.display_name.split(",")[0];
          $(rid).innerHTML = ""; $(pid).value = name;
          onPick({ lat: +x.lat, lon: +x.lon, place: name });
        });
      } catch (e) { $(rid).innerHTML = `<li class="muted">Search is not available just now. Please try again in a moment.</li>`; }
    };
    $(bid).onclick = go;
    $(qid).addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } });
  }

  /* ---------- the alumnus page ---------- */
  async function alumnusPage(me) {
    document.querySelector(".end").hidden = false;
    $("alumnus").hidden = false;
    $("hello").textContent = `Welcome back, ${first(me.name)}`;
    $("aname").value = me.name; $("aemail").value = me.email;
    const when = new Date().toISOString();
    /* every place they've been with us; the latest is last */
    const venues = (me.venues && me.venues.length) ? me.venues : [me.venue], many = venues.length > 1;
    const latest = venues[venues.length - 1];
    const B = { name: "Dyski", place: many ? "Dyski" : me.label, lat: latest[0], lon: latest[1] };
    if (me.lead) $("intro1").textContent = "A big part of Dyski is collaboration, and you've helped make it happen. You know the feeling better than anyone: a week of people who'd only just met, making something none of them would have made alone.";
    if (many) $("intro2").textContent = `So I've made you something. This is a graphic score drawn from the ${[,'one','two','three','four','five','six','seven','eight','nine','ten'][venues.length] || venues.length} places where you've spent time at Dyski, marked from the land itself.`;
    /* a personal message for this alum, if one has been written for them, replaces the standard thanks */
    if (me.message) $("athanks").textContent = me.message;
    /* a few people get their own words at the top of the page, such as someone who gave their place away */
    const own = me.page || {};
    if (own.kick) document.querySelector("#alumnus .kick").textContent = own.kick;
    if (own.hello) $("hello").textContent = own.hello;
    if (own.intro1) $("intro1").textContent = own.intro1;
    if (own.intro2) $("intro2").textContent = own.intro2;
    /* a few people get their own label on the score, such as a supporter of Dyski Access CIC */
    const kicker = me.kicker || (me.lead ? "Dyski residency lead" : "Dyski alumni"), thanks = me.thanks || "With thanks for being part of Dyski";
    const list = me.residencies.length > 6 ? me.residencies.slice(0, 5).concat([`and ${me.residencies.length - 5} more`]) : me.residencies;
    const note = [{ text: kicker, size: 11, color: PB }].concat(list.map(t => ({ text: t }))).concat([{ text: "" }, { text: thanks }]);
    const sheet = $("asheet"), status = s => { const el = sheet.querySelector(".loading"); if (el) el.textContent = s; };
    /* all the maps at once, rather than one after another */
    const vp = venues.map(v => ({ name: "Dyski", place: "Dyski", lat: v[0], lon: v[1] }));
    const [, ...VD] = await Promise.all([land()].concat(vp.map(p => placeData(p))));
    const DB = VD[VD.length - 1], others = vp.slice(0, -1).map((p, i) => ({ p, D: VD[i] }));
    const bands = () => others.map(x => ({ p: x.p, D: JSON.parse(JSON.stringify(x.D)) }));
    let pin = null, last = null;
    const residencyScore = () => placePreview(B, JSON.parse(JSON.stringify(DB)), when, "ap", { marks: true, kicker, note: list.map(t => ({ text: t })).concat([{ text: "" }, { text: thanks }]), footer: me.name, bands: bands() });
    const show = sc => { last = sc; sheet.innerHTML = sc.svg; $("adown").hidden = false; $("adownpng").hidden = false; };
    show(residencyScore());

    /* adding where they are now: the score redraws between them and the places they spent time at Dyski */
    const setPin = async p => {
      pin = p; $("aplace").value = p.place; $("aq").value = p.place; $("hq").value = p.place;
      $("hres").innerHTML = ""; $("ares").innerHTML = "";
      sheet.innerHTML = `<div class="loading">Drawing the map of ${esc(p.place)}</div>`;
      try {
        const A = { name: me.name, place: p.place, lat: snap(p.lat), lon: snap(p.lon) };
        const DA = await placeData(A, status);
        show(makeScore(A, B, DA, JSON.parse(JSON.stringify(DB)), when, "as", { note, bands: bands() }));
        $("hereq").textContent = many
          ? `This is your score between ${p.place} and the ${venues.length} places where you've spent time at Dyski, made for this moment. Try another place if you like.`
          : `This is your score between ${p.place} and ${own.where || "the place where you spent your week at Dyski"}, made for this moment. Try another place if you like.`;
        $("aundo").hidden = false;
      } catch (e) {
        console.error(e);
        show(residencyScore());
        $("hereq").textContent = `The map of ${p.place} could not be drawn just now. Please try again in a moment, or try a nearby town.`;
      }
    };
    finder("hq", "hfind", "hres", "aplace", setPin);
    finder("aq", "afind", "ares", "aplace", setPin);
    $("aundo").onclick = () => { show(residencyScore()); $("aundo").hidden = true; };
    $("adownpng").onclick = async e => { e.target.textContent = "Preparing…"; try { await downloadPng(await withFont(last.svg), `sound-maps-alumni-${(pin && !$("aundo").hidden ? pin.place + "-" : "") + me.label}.png`.replace(/\s+/g, "-").toLowerCase()); } finally { e.target.textContent = "Download your score (PNG)"; } };
    $("adown").onclick = async () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([await withFont(last.svg)], { type: "image/svg+xml" }));
      a.download = `sound-maps-alumni-${(pin && !$("aundo").hidden ? pin.place + "-" : "") + me.label}.svg`.replace(/\s+/g, "-").toLowerCase();
      a.click();
    };

    const choice = () => (document.querySelector('input[name="choice"]:checked') || {}).value || "open";
    document.querySelectorAll('input[name="choice"]').forEach(r => r.onchange = () => { $("friendbox").hidden = choice() !== "friend"; });

    $("aform").onsubmit = async e => {
      e.preventDefault();
      const msg = $("amsg"), place = $("aplace").value.trim();
      if (!pin) { msg.textContent = "Please search for where you'll make the music and choose it from the list."; $("aq").focus(); return; }
      if (!place) { msg.textContent = "Please type the name of your place, as it will appear on the map."; return; }
      if (choice() === "friend" && (!$("fname").value.trim() || !$("femail").value.trim())) { msg.textContent = "Please give your friend's name and email."; return; }
      msg.textContent = "Sending…";
      try {
        const r = await apiPost({ action: "signup", alumni: CODE, choice: choice(), friendName: $("fname").value, friendEmail: $("femail").value, friendNote: $("fnote").value,
          name: $("aname").value, email: $("aemail").value, place, lat: pin.lat, lon: pin.lon, collabs: +$("acollabs").value,
          social: $("asocial").value, via: "alumni", consent: $("aconsent").checked, adult: true, list: false });
        if (!r.ok) { msg.textContent = r.error || "Something went wrong. Please try again."; return; }
        const said = {
          open: "You're in. On Monday 4\u00a0January we'll pair you with someone and email you your score.",
          alumni: r.paired ? "You're paired with someone else from the Dyski alumni. Your score is on its way to you both by email." : "You're in. We'll pair you with someone else from the Dyski alumni, or with someone in the main draw on Monday 4\u00a0January if there's nobody, and email you your score.",
          friend: `Your invitation is on its way to ${first($("fname").value)}. When they say yes, your shared score is made straight away and you'll both get it by email.`
        }[choice()];
        msg.textContent = (r.already && choice() !== "friend" ? "You were already signed up, so we've updated how you'd like to take part. " : "") + said;
        if (r.again) msg.textContent = `You've already invited ${first($("fname").value)}. We won't email them twice.`;
        $("again").hidden = false;
      } catch (err) { msg.textContent = "Something went wrong. Please try again."; }
    };

    $("gform").onsubmit = async e => {
      e.preventDefault();
      const msg = $("gmsg");
      msg.textContent = "Sending…";
      try {
        const r = await apiPost({ action: "invite", alumni: CODE, email: $("aemail").value, friendName: $("gname").value, friendEmail: $("gemail").value, friendNote: $("gnote").value });
        if (!r.ok) { msg.textContent = r.error || "Something went wrong. Please try again."; return; }
        msg.textContent = r.again ? "You've already invited them. We won't email them twice." : `Sent. When ${first($("gname").value)} says yes, your shared score is made straight away.`;
        if (!r.again) $("gform").reset();
      } catch (err) { msg.textContent = "Something went wrong. Please try again."; }
    };
  }

  /* ---------- the page a friend opens from their invitation ---------- */
  async function friendPage(info) {
    $("friend").hidden = false;
    $("fhello").textContent = `${first(info.from)} would like to make a piece with you`;
    $("fwho").textContent = info.alumni
      ? `${info.from} has been on a Dyski residency, and has invited you to make a piece of music together for Sound\u00a0Maps\u00a0|\u00a0Duets.`
      : `${info.from} has signed up to Sound\u00a0Maps\u00a0|\u00a0Duets, and has invited you to make a piece of music together.`;
    if (info.friend) $("yname").value = info.friend;
    document.querySelectorAll(".fromname").forEach(el => el.textContent = first(info.from));
    if (info.note) { $("fnoteshow").textContent = info.note; $("fnoteshow").hidden = false; $("fwho").textContent += ` ${first(info.from)} wrote:`; }
    if (info.status && info.status !== "sent") {
      $("fform").innerHTML = `<p>This invitation has already been answered. You can still <a href="./#takepart">sign up to Sound\u00a0Maps\u00a0|\u00a0Duets</a> and be paired with someone new.</p>`;
    }
    const A = { name: info.from, place: info.place, lat: info.lat, lon: info.lon }, when = new Date().toISOString();
    const sheet = $("fsheet"), status = s => { const el = sheet.querySelector(".loading"); if (el) el.textContent = s; };
    await land();
    const DA = await placeData(A, status);
    let pin = null;
    const draw = async () => {
      if (!pin) { sheet.innerHTML = placePreview(A, JSON.parse(JSON.stringify(DA)), when, "fp", { color: PA, kicker: `${first(info.from)}'s place`, footer: `An invitation from ${info.from}` }).svg; return; }
      sheet.innerHTML = `<div class="loading">Drawing the preview</div>`;
      const B = { name: $("yname").value || "You", place: pin.place, lat: pin.lat, lon: pin.lon };
      const DB = await placeData(B, status);
      sheet.innerHTML = makeScore(A, B, JSON.parse(JSON.stringify(DA)), DB, when, "fs", { note: [{ text: "A preview: your score is made", size: 10 }, { text: "the moment you say yes" }] }).svg;
    };
    await draw();
    finder("fq", "ffind", "fres", "fplace", p => { pin = p; draw().catch(e => { console.error(e); sheet.innerHTML = `<div class="loading">The map could not be drawn just now. Please try again in a few minutes.</div>`; }); });
    $("fform").onsubmit = async e => {
      e.preventDefault();
      const msg = $("fmsg"), place = $("fplace").value.trim();
      if (!pin) { msg.textContent = "Please search for your town and choose it from the list."; $("fq").focus(); return; }
      if (!place) { msg.textContent = "Please type the name of your place, as it will appear on the map."; return; }
      msg.textContent = "Sending…";
      try {
        const r = await apiPost({ action: "signup", invite: INVITE, name: $("yname").value, email: $("yemail").value, place, mapName: pin.place || "", lat: pin.lat, lon: pin.lon,
          collabs: 1, social: $("ysocial").value, via: "invite", consent: $("yconsent").checked, adult: $("yadult").checked, list: $("ylist").checked });
        if (!r.ok) { msg.textContent = r.error || "Something went wrong. Please try again."; return; }
        /* save their place's map, but never keep them waiting on a busy map server: their score page draws it anyway */
        await Promise.race([placeData({ place, lat: snap(pin.lat), lon: snap(pin.lon) }).catch(() => {}), new Promise(r => setTimeout(r, 4000))]);
        if (r.paired && r.token) { msg.textContent = "You're paired. Opening your score…"; location.href = "score.html?t=" + encodeURIComponent(r.token) + (r.key ? "&k=" + encodeURIComponent(r.key) : ""); return; }
        const later = "we'll pair you with someone on Monday 4\u00a0January and email you your score.";
        if (r.reason === "used") msg.textContent = "You're signed up. This invitation had already been answered, so " + later;
        else if (r.reason === "full") msg.textContent = `You're signed up. ${first(info.from)} already has a partner for Sound\u00a0Maps\u00a0|\u00a0Duets, so ` + later;
        else msg.textContent = "You're signed up, and " + later;
      } catch (err) { msg.textContent = "Something went wrong. Please try again."; }
    };
  }

  async function start() {
    try {
      if (CODE) {
        const me = await openAlumnus(CODE);
        $("alload").hidden = true;
        if (!me) { $("bad").hidden = false; return; }
        await alumnusPage(me);
      } else if (INVITE) {
        const info = await apiGet({ action: "inviteinfo", i: INVITE });
        $("alload").hidden = true;
        if (!info || info.error) { $("bad").hidden = false; return; }
        await friendPage(info);
      } else { $("alload").hidden = true; $("bad").hidden = false; }
    } catch (e) {
      $("alload").textContent = "This page could not be opened just now. Please try again in a few minutes.";
    }
  }
  start();
})();
