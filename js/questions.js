/* Sound Maps | Duets: the pairing questions. Used on questions.html (from the link in each person's email) and
   on the sign up page straight after someone signs up. Everything is tied to the person's private key. */
(function () {
  const C = window.SOUNDMAPS;
  const EXPERIENCE = ["I'm new to it and finding my way", "I make it regularly, alongside other work", "I release, perform or exhibit my work", "It's my job (performing, composing, session work, sound design)", "I research or teach it (at a university or similar)"];
  const MAKES = ["Electronic music: synths, modular, production", "Instruments, voice and songs", "Composition and scores", "Improvisation and experimental music", "Field recording and found sound", "Sound art, installation and research", "Other"];
  const PARTNER = ["Someone who makes similar things to me", "Someone who makes different things from me", "Surprise me"];
  const WAYS = ["Sending sounds back and forth", "Taking turns on one piece", "Each making half", "Talking it through first", "Playing live together", "Surprise me, I'd like to try a new way"];
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* a busy moment or a poor connection can make one try fail, so try up to three times before saying so */
  async function tryThree(send) {
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const j = await (await send()).json();
        if (j && (j.ok || !/busy/i.test(j.error || ""))) return j;
        last = j;
      } catch (e) { last = e; }
      if (i < 2) await new Promise(res => setTimeout(res, 2000 * (i + 1)));
    }
    if (!last || !last.error) throw last;
    return last;
  }
  function apiGet(params) {
    const u = new URL(C.API_URL);
    Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
    return tryThree(() => fetch(u.toString()));
  }
  function apiPost(body) {
    return tryThree(() => fetch(C.API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body) }));
  }

  /* some mail apps add what follows the link, such as a bracket and a full stop, to the link itself: keep only the code */
  function cleanKey(key) {
    const found = String(key || "").match(/(?:^|[^a-z0-9])([a-f0-9]{32})(?![a-z0-9])/i);
    return found ? found[1].toLowerCase() : key;
  }

  function radios(name, opts, chosen) {
    return opts.map(o => `<label class="check"><input type="radio" name="${name}" value="${esc(o)}"${o === chosen ? " checked" : ""}> ${esc(o)}</label>`).join("");
  }
  function boxes(name, opts, chosen) {
    return opts.map(o => `<label class="check"><input type="checkbox" name="${name}" value="${esc(o)}"${(chosen || []).indexOf(o) >= 0 ? " checked" : ""}> ${esc(o)}</label>`).join("");
  }

  function form(me, intro) {
    const a = me.answers || {};
    const paired = (me.partners || []).length;
    return `
      ${intro ? `<p class="lede">${esc(intro)}</p>` : ""}
      ${paired ? `<p>You're already paired with ${esc(me.partners.join(" and "))}. If you also chose a Duet with someone new, these answers help us pair you well on Monday 4 January. If not, you can still add a note at the end.</p>` : ""}
      <p>There are no wrong answers, and you can leave any question blank. Your answers just help us find you a partner.</p>
      <form id="qform" class="questions">
        <fieldset><legend>1. Which is closest to where you are with your music or sound right now? Tick any that fit.</legend>${boxes("experience", EXPERIENCE, a.experience)}</fieldset>
        <fieldset><legend>2. What do you mostly make? Tick one or two.</legend>${boxes("makes", MAKES, a.makes)}
          <input id="qother" maxlength="120" placeholder="What else do you make?" value="${esc(a.makesOther || "")}"${(a.makes || []).indexOf("Other") >= 0 ? "" : " hidden"}></fieldset>
        <fieldset><legend>3. Thinking about what you make (question 2), who would you like to be paired with?</legend>${radios("partner", PARTNER, a.partner)}</fieldset>
        <label for="qtry">4. What would you like to get out of your Duet?</label>
        <textarea id="qtry" rows="2" maxlength="300">${esc(a.try || "")}</textarea>
        <label for="qnote">Anything else we should know? For example, if you chose two Duets.</label>
        <textarea id="qnote" rows="3" maxlength="600">${esc(a.note || "")}</textarea>
        <button type="submit">Send answers</button> <span id="qmsg" class="muted" role="status"></span>
      </form>`;
  }

  /* draw the questions into `el` for the person with `key`. `intro` is the line shown first, if any */
  async function render(el, key, intro) {
    key = cleanKey(key);
    el.innerHTML = '<p class="muted">Opening your questions…</p>';
    let me;
    try { me = await apiGet({ action: "me", k: key }); } catch (e) { me = { error: "Something went wrong. Please try again." }; }
    if (!me.error && !me.left && !me.name) me = { error: "Something went wrong opening your questions." };
    if (me.error) { el.innerHTML = `<p>${esc(me.error)} If it still doesn't open, email ${esc(C.CONTACT_EMAIL)}.</p>`; return; }
    if (me.left) { el.innerHTML = `<p>You've left Sound Maps | Duets. If you'd like to come back, email ${esc(C.CONTACT_EMAIL)}.</p>`; return; }
    el.innerHTML = form(me, intro);
    const f = el.querySelector("#qform"), msg = el.querySelector("#qmsg"), other = el.querySelector("#qother");
    f.querySelector('input[name="makes"][value="Other"]').addEventListener("change", e => { other.hidden = !e.target.checked; if (e.target.checked) other.focus(); });
    /* one or two: once two are ticked, the rest wait until one is unticked */
    const makes = Array.from(f.querySelectorAll('input[name="makes"]'));
    const limit = () => { const n = makes.filter(x => x.checked).length; makes.forEach(x => { x.disabled = !x.checked && n >= 2; }); };
    makes.forEach(x => x.addEventListener("change", limit)); limit();
    const picked = n => Array.from(f.querySelectorAll(`input[name="${n}"]:checked`)).map(x => x.value);
    f.addEventListener("submit", async ev => {
      ev.preventDefault();
      msg.textContent = "Sending…";
      try {
        const r = await apiPost({ action: "answers", k: key, experience: picked("experience"), makes: picked("makes"), makesOther: picked("makes").indexOf("Other") >= 0 ? other.value : "", partner: picked("partner")[0] || "", try: f.querySelector("#qtry").value, note: f.querySelector("#qnote").value });
        if (!r.ok) { msg.textContent = "Something went wrong sending your answers. Please try again, or reply to your email with them."; return; }
        const next = me.wantsNew === false ? "" : (new Date() < new Date("2027-01-04T08:00:00Z") ? " We'll email you on Monday 4 January with your partner." : " We'll email you as soon as you have a partner.");
        el.innerHTML = `<div class="okbox"><span>Thanks, that's everything we need.${next} If you change your mind about an answer, use the link in your email.</span></div>`;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (e) { msg.textContent = "Something went wrong. Please try again."; }
    });
  }

  window.DuetsQuestions = { render };
})();
