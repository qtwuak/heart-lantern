/* Heart Lantern 心燈 - extras added after the progress-demo feedback:
   1. calm background music + sound effects (Web Audio, nothing downloaded)
   2. advice based on what a student writes (runs on the device, nothing is sent anywhere)
   3. professional help directory
   4. profile page (picture, bio, activity) and sharing */
(function () {
  "use strict";
  var A = HL.app, h = A.h, store = A.store, S = A.S;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================= 1. SOUND ================= */
  var cfg = Object.assign({ music: false, mv: 60, sfx: true, sv: 80 }, store.get("audio", {}));
  var ctx = null, musicBus = null, sfxBus = null, comp = null, musicTimer = null, step = 0, musicOn = false;
  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var CHORDS = [[50, 57, 61, 64, 69], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 57, 59, 64]];
  var BELLS = [74, 76, 78, 81, 83, 86];

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(comp);
        sfxBus = ctx.createGain(); sfxBus.connect(comp); setLevels();
        /* a soft echo so the music feels roomy */
        var d = ctx.createDelay(1.5), fb = ctx.createGain(), wet = ctx.createGain(), lp = ctx.createBiquadFilter();
        d.delayTime.value = .62; fb.gain.value = .45; wet.gain.value = .5; lp.type = "lowpass"; lp.frequency.value = 1800;
        musicBus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(comp);
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function setLevels() {
    if (!ctx) return;
    sfxBus.gain.value = cfg.sfx ? Math.pow(cfg.sv / 100, 1.2) * 1.5 : 0;
    musicBus.gain.setTargetAtTime(musicOn ? Math.pow(cfg.mv / 100, 1.5) * .9 : 0, ctx.currentTime, .6);
  }
  function save() { store.set("audio", cfg); }

  function voice(dest, freq, t, dur, peak, type, detune) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine"; o.frequency.value = freq; if (detune) o.detune.value = detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + dur * .35); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
  }
  function bell(dest, freq, t, peak, len) {
    var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = freq; o2.type = "sine"; o2.frequency.value = freq * 2.01;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + (len || 2.2));
    var g2 = ctx.createGain(); g2.gain.value = .25; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t + (len || 2.2) + .1); o2.stop(t + (len || 2.2) + .1);
  }
  function playChord() {
    if (!musicOn || !ctx) return;
    var t = ctx.currentTime + .1, ch = CHORDS[step % CHORDS.length], lp = ctx.createBiquadFilter(), bus = ctx.createGain();
    lp.type = "lowpass"; lp.frequency.value = 1100; bus.gain.value = 1; bus.connect(lp); lp.connect(musicBus);
    ch.forEach(function (m, i) { voice(bus, mtof(m), t, 9.5, i === 0 ? .13 : .075, i % 2 ? "triangle" : "sine", (i - 2) * 4); });
    var n = 2 + (step % 2);
    for (var k = 0; k < n; k++) bell(musicBus, mtof(BELLS[Math.floor(Math.random() * BELLS.length)]), t + 1.5 + k * 2.6 + Math.random(), .05, 3);
    step++;
  }
  function startMusic() {
    if (!ensure()) return false;
    if (musicOn) return true;
    musicOn = true; setLevels(); playChord(); musicTimer = setInterval(playChord, 8000); return true;
  }
  function stopMusic() {
    musicOn = false; clearInterval(musicTimer); musicTimer = null; if (ctx) setLevels();
  }

  var SFX = {
    tap: function (t, d) { voice(d, 880, t, .09, .16, "sine"); },
    star: function (t, d) { [659.25, 783.99, 987.77, 1318.5].forEach(function (f, i) { bell(d, f, t + i * .11, .28, 1.6); }); },
    release: function (t, d) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(900, t + 1.6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .4); g.gain.linearRampToValueAtTime(0, t + 1.8); o.connect(g); g.connect(d); o.start(t); o.stop(t + 1.9);
      [783.99, 1174.7, 1568].forEach(function (f, i) { bell(d, f, t + .5 + i * .25, .22, 2); });
    },
    done: function (t, d) { bell(d, 880, t, .4, 1.8); bell(d, 1318.5, t + .35, .35, 2.2); },
    breathIn: function (t, d) { voice(d, 392, t, 3.8, .16, "sine"); voice(d, 587.33, t, 3.8, .08, "sine"); },
    breathOut: function (t, d) { voice(d, 330, t, 3.8, .16, "sine"); voice(d, 196, t, 3.8, .1, "sine"); },
    hold: function (t, d) { voice(d, 700, t, .12, .07, "sine"); }
  };
  HL.sfx = function (name) {
    if (!cfg.sfx || !SFX[name]) return;
    if (!ensure()) return;
    try { SFX[name](ctx.currentTime + .01, sfxBus); } catch (e) {}
  };

  function paintSound() {
    var m = $("#musicToggle"), f = $("#sfxToggle");
    m.setAttribute("aria-checked", String(musicOn)); f.setAttribute("aria-checked", String(cfg.sfx));
    $("#musicVol").value = cfg.mv; $("#sfxVol").value = cfg.sv;
    var b = $("#soundBtn"); b.textContent = musicOn ? "Music on" : "Sound"; b.setAttribute("aria-pressed", String(musicOn));
  }
  function buildSound() {
    var d = $("#soundDlg");
    $("#soundBtn").addEventListener("click", function () { paintSound(); d.showModal(); });
    $("#soundClose").addEventListener("click", function () { d.close(); });
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    $("#musicToggle").addEventListener("click", function () {
      if (musicOn) { stopMusic(); cfg.music = false; } else { cfg.music = startMusic(); }
      save(); paintSound();
    });
    $("#sfxToggle").addEventListener("click", function () { cfg.sfx = !cfg.sfx; save(); setLevels(); paintSound(); if (cfg.sfx) HL.sfx("star"); });
    $("#musicVol").addEventListener("input", function (e) { cfg.mv = Number(e.target.value); save(); if (ctx) setLevels(); });
    $("#sfxVol").addEventListener("input", function (e) { cfg.sv = Number(e.target.value); save(); if (ctx) setLevels(); });
    $("#sfxVol").addEventListener("change", function () { HL.sfx("tap"); });
    $("#sfxTest").addEventListener("click", function () { var was = cfg.sfx; cfg.sfx = true; setLevels(); HL.sfx("star"); cfg.sfx = was; if (!was) setTimeout(setLevels, 1800); });
    /* browsers only allow sound after a tap, so a remembered "music on" starts on the first touch */
    if (cfg.music) {
      var once = function () { document.removeEventListener("pointerdown", once, true); document.removeEventListener("keydown", once, true); if (cfg.music && startMusic()) paintSound(); };
      document.addEventListener("pointerdown", once, true); document.addEventListener("keydown", once, true);
    }
    /* a soft tap on buttons */
    document.addEventListener("click", function (e) {
      var t = e.target.closest && e.target.closest(".btn, .chip, .pill-btn, .tile, .switch, .weather .w, .seg button");
      if (t && t.id !== "sfxTest" && t.id !== "musicToggle" && t.id !== "sfxToggle") HL.sfx("tap");
    });
    document.addEventListener("visibilitychange", function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (musicOn || cfg.sfx) ctx.resume(); });
    paintSound();
  }

  /* ================= 2. ADVICE FROM WHAT YOU WRITE ================= */
  var FLAG = /(hopeless|worthless|no point|can'?t go on|can'?t do this anymore|nobody would (miss|care)|burden to (everyone|everybody|my)|絕望|沒意義|撐不下去|活著好累|沒有人在乎)/i;
  var THEMES = [
    { k: "exam", re: /(exam|midterm|final|quiz|blank|考試|期中|期末|小考)/i, t: "Exam pressure", b: "Pick the one topic that scares you most and work on it for 25 minutes, then stop. Quiz yourself instead of rereading, and protect tonight's sleep. A rested brain recalls more than two extra hours of cramming.", a: ["Exam week tools", "#exams"] },
    { k: "work", re: /(deadline|assignment|homework|report|group|teammate|project|作業|報告|分組|組員|趕)/i, t: "Too much on your plate", b: "Write every task down, then choose only the next physical step for the most urgent one. If a teammate is the problem, send one short, specific message about what you need and by when. Asking for an extension early is normal.", a: ["Guide: start when it feels too big", "#library"] },
    { k: "sleep", re: /(sleep|insomnia|awake|exhaust|tired|3 ?a\.?m|失眠|睡不著|睡眠|累)/i, t: "Sleep", b: "Tired minds make every worry louder. Try the wind-down plan tonight: last coffee eight hours before bed, phone away 30 minutes before, and a brain dump on paper so your head can put the list down.", a: ["Wind-down planner", "#toolkit/sleep"] },
    { k: "lonely", re: /(lonely|alone|no friends|isolated|homesick|miss home|孤單|寂寞|想家|沒有朋友)/i, t: "Feeling alone", b: "Loneliness is common at university, even when people look busy and cheerful. One small reach-out beats a big plan: message one person with a simple question, or ask someone to share a meal. Calling home counts too.", a: ["Read a lantern from others", "#lanterns"] },
    { k: "family", re: /(parent|mum|mom|dad|family|爸|媽|家人|家裡)/i, t: "Family on your mind", b: "It can help to say what you need out loud, for example 'I just need you to listen tonight.' If a conversation is too heavy, write what you want to say first, then decide how much to share.", a: ["Talk it through with Ze", "#ze"] },
    { k: "money", re: /(money|rent|broke|tuition|debt|part-time job|錢|學費|打工|經濟)/i, t: "Money stress", b: "Money worries are easier to face with numbers on paper: list what comes in and what must go out this month. The student affairs office can tell you about scholarships, emergency aid and work-study.", a: ["See help and guides", "#library"] },
    { k: "love", re: /(boyfriend|girlfriend|breakup|broke up|partner|crush|分手|男友|女友|感情|失戀)/i, t: "Relationship pain", b: "Heartbreak is real stress. Keep your basics steady: food, sleep and one walk a day. Try not to make big decisions on the worst night, and let a friend sit with you.", a: ["Talk it through with Ze", "#ze"] },
    { k: "anx", re: /(anxious|anxiety|panic|worried|nervous|overthink|焦慮|緊張|恐慌|擔心|害怕)/i, t: "Anxious thoughts", b: "Breathe out for longer than you breathe in, then write the worry as one sentence and ask what you would tell a friend with the same thought. The worry sorter separates what you can act on from what you cannot.", a: ["Worry sorter", "#toolkit/worry"], breathe: true },
    { k: "low", re: /(sad|depress|empty|numb|cry|crying|down|難過|憂鬱|空虛|哭|低落)/i, t: "A low patch", b: "You do not need to push through it alone. Do one very small kind thing for yourself today: water, a shower, a short walk. If it has lasted more than two weeks, talking to a counsellor is a good next step, not a last resort.", a: ["Find a counsellor", "#library"] },
    { k: "cmp", re: /(compare|comparing|behind|failure|not good enough|stupid|useless|比較|落後|不夠好|沒用)/i, t: "Comparing yourself", b: "You are seeing everyone else's highlights and your own worst nights. Write three things you can do now that you could not do last term. Progress is measured against you, not them.", a: ["Reframe a thought", "#toolkit/reframe"] },
    { k: "mot", re: /(procrastinat|motivation|can'?t start|lazy|unmotivated|拖延|沒動力|不想念書)/i, t: "Hard to start", b: "Make the first step ridiculously small: open the file and write the title, or set a 10-minute timer and stop when it rings. Starting changes the feeling; waiting for the feeling does not.", a: ["Focus timer", "#exams"] },
    { k: "pos", re: /(happy|proud|grateful|thankful|good day|better today|win|開心|驕傲|感謝|進步|很棒)/i, t: "A bright spot", b: "Name exactly what made it good, such as the person, place or thing you did, so you can repeat it on a harder day. Sharing it as a lantern lights someone else's sky too.", a: ["Share it as a lantern", "#lanterns"] }
  ];
  function analyse(text, e) {
    text = (text || "").trim(); var out = { themes: [], flag: FLAG.test(text) };
    THEMES.forEach(function (t) { if (t.re.test(text)) out.themes.push(t); });
    var neg = out.themes.some(function (t) { return t.k !== "pos"; });
    if (neg) out.themes = out.themes.filter(function (t) { return t.k !== "pos"; });
    out.themes = out.themes.slice(0, 2);
    if (!out.themes.length && e) {
      if (e.sleep != null && e.sleep < 6) out.themes.push(THEMES[2]);
      else if (e.mood && e.mood <= 2) out.themes.push(THEMES[8]);
      else if (e.stress >= 4) out.themes.push(THEMES[7]);
    }
    return out;
  }
  function adviceCard(text, e) {
    var r = analyse(text, e), card = h("div", { class: "card advice" });
    card.appendChild(h("h2", { text: "Something that might help" }));
    if (!r.themes.length) {
      card.appendChild(h("p", { class: "sub", text: "Thank you for writing that down. Putting a feeling into words already takes some weight off. If you want, add what you need most right now: rest, company, or a plan." }));
      card.appendChild(h("div", { class: "row" }, h("a", { class: "btn", href: "#ze", text: "Talk it through with Ze" })));
    }
    r.themes.forEach(function (t) {
      var row = h("div", { class: "row" }, h("a", { class: "btn btn-sm", href: t.a[1], text: t.a[0] }));
      if (t.breathe) row.appendChild(h("button", { type: "button", class: "btn btn-sm", text: "Breathe for 1 minute", onclick: function () { HL.openBreath(1); } }));
      card.appendChild(h("div", { class: "tip-block" }, h("h3", { text: t.t }), h("p", { text: t.b }), row));
    });
    card.appendChild(h("p", { class: "fine", text: "This advice is picked on your device from the words you wrote. Nothing is sent anywhere. It is a nudge, not a diagnosis." }));
    var wrap = h("div", {}, card);
    if (r.flag) { wrap.insertBefore(A.crisisCard(), card); }
    return wrap;
  }
  HL.afterCheckin = function (e) {
    var box = $("#advice"); box.textContent = "";
    if (!e || !e.note || e.note.length < 8 || A.CRISIS.test(e.note)) return;
    box.appendChild(adviceCard(e.note, e));
  };
  function buildAdvice() {
    $("#wallAdviceBtn").addEventListener("click", function () {
      var v = $("#wallText").value, box = $("#wallAdvice"); box.textContent = "";
      if (v.trim().length < 8) { $("#wallMsg").textContent = "Write a little more, then ask for advice."; return; }
      if (A.CRISIS.test(v)) { box.appendChild(A.crisisCard()); return; }
      box.appendChild(adviceCard(v, null));
    });
  }

  /* ================= 3. HELP DIRECTORY ================= */
  var DIR = [
    { cat: "Hotlines", name: "1925 Safe Mind Line (安心專線)", for: "Stress, low mood, thoughts of suicide. Talk to a trained counsellor.", when: "Free, 24 hours", cost: "Free", tel: "1925" },
    { cat: "Hotlines", name: "1995 Lifeline (生命線)", for: "Crisis, suicide prevention, relationships. Mostly in Chinese.", when: "24 hours", cost: "Free", tel: "1995" },
    { cat: "Hotlines", name: "1980 Teacher Chang (張老師)", for: "Everyday worries, school, family and friends.", when: "Mon to Sat 9–12, 14–17, 18–21:30. Sun 9–12, 14–17. Hours can vary by area.", cost: "Free", tel: "1980" },
    { cat: "Hotlines", name: "113 Protection line (保護專線)", for: "Abuse, violence, sexual harassment or assault.", when: "24 hours", cost: "Free", tel: "113" },
    { cat: "Emergency", name: "119 Ambulance and fire / 110 Police", for: "Immediate danger to you or someone else.", when: "24 hours", cost: "Free", tel: "119", tel2: "110" },
    { cat: "On campus", name: "YZU Counseling and Career Development Section (諮就組)", for: "Free individual counselling for YZU students. You do not need to be in crisis.", when: "Mon to Fri, 09:00–11:30 and 13:00–16:30. Room R8302, Student Activity Center.", cost: "Free for students", mail: "wecare@saturn.yzu.edu.tw", url: "https://www.yzu.edu.tw/admin/st/index.php/en-us/counseling-guidence/counseling-services/individual-counseling", urlLabel: "YZU counselling page" },
    { cat: "On campus", name: "Your class tutor (導師)", for: "Someone who knows your course. Can help with absences, extensions and finding the right office.", when: "During office hours or by message.", cost: "Free" },
    { cat: "Counsellors and clinics", name: "Youth and young-adult mental health support programme (青壯世代心理健康支持方案)", for: "Three free counselling sessions at partner clinics for ages 15 to 45. Check which clinics have open slots, then book.", when: "2026 edition. Bring ID.", cost: "3 free sessions", url: "https://mohw.gov.tw/cp-2704-85046-1.html", urlLabel: "Ministry of Health and Welfare page" },
    { cat: "Counsellors and clinics", name: "Psychiatric clinics and hospital psychiatry (精神科)", for: "Assessment and treatment by a doctor, including medicine. Useful when low mood, anxiety or sleep problems last for weeks.", when: "Book by phone or online. Bring your NHI card.", cost: "Covered by National Health Insurance, small co-payment" },
    { cat: "Counsellors and clinics", name: "Private counselling centres (心理諮商所)", for: "Longer one-to-one talking therapy with a licensed counselling psychologist (諮商心理師).", when: "By appointment.", cost: "Self-pay, fees vary. Ask the price first and check the practitioner is licensed." }
  ];
  var dirCat = "All";
  function paintDir() {
    var f = $("#dirFilters"); f.textContent = "";
    ["All", "Hotlines", "On campus", "Counsellors and clinics", "Emergency"].forEach(function (c) {
      f.appendChild(h("button", { type: "button", class: "chip", "aria-pressed": String(dirCat === c), text: c, onclick: function () { dirCat = c; paintDir(); } }));
    });
    var ul = $("#dirList"); ul.textContent = "";
    DIR.filter(function (x) { return dirCat === "All" || x.cat === dirCat; }).forEach(function (x) {
      var acts = h("div", { class: "row" });
      if (x.tel) acts.appendChild(h("a", { class: "btn btn-sm btn-primary", href: "tel:" + x.tel, text: "Call " + x.tel }));
      if (x.tel2) acts.appendChild(h("a", { class: "btn btn-sm", href: "tel:" + x.tel2, text: "Call " + x.tel2 }));
      if (x.mail) acts.appendChild(h("a", { class: "btn btn-sm", href: "mailto:" + x.mail, text: "Email" }));
      if (x.url) acts.appendChild(h("a", { class: "btn btn-sm btn-ghost", href: x.url, target: "_blank", rel: "noopener", text: x.urlLabel || "Website" }));
      ul.appendChild(h("li", {}, h("div", { class: "dir-top" }, h("h3", { text: x.name }), h("span", { class: "tag", text: x.cost })), h("p", { text: x.for }), h("p", { class: "fine", text: x.when }), acts));
    });
    $("#dirNote").textContent = "Details checked in December 2026. Hours and programmes can change, so check the linked page or call to confirm.";
  }

  /* ================= 4. PROFILE + SHARING ================= */
  var MOODNAME = { 1: "Stormy", 2: "Rainy", 3: "Cloudy", 4: "Mostly clear", 5: "Sunny" };
  var MOODCOL = { 1: "#8E9CFF", 2: "#7FB6FF", 3: "#B7A8E8", 4: "#FFD27A", 5: "#FFAA70" };
  var prof = function () { return Object.assign({ name: "", bio: "", avatar: "" }, store.get("profile", {})); };
  HL.profileSync = function () { var p = prof(); return { name: p.name, bio: p.bio }; };
  HL.profileApply = function (d) {
    var p = prof(); if (!p.name && d.name) p.name = String(d.name).slice(0, 24); if (!p.bio && d.bio) p.bio = String(d.bio).slice(0, 160); store.set("profile", p);
  };
  function paintAvatar() {
    var p = prof(), av = $("#avatar"); av.textContent = "";
    if (p.avatar) { av.appendChild(h("img", { src: p.avatar, alt: "" })); av.classList.add("has"); } else { av.classList.remove("has"); av.textContent = (p.name || "?").trim().charAt(0).toUpperCase() || "?"; }
    av.setAttribute("aria-label", p.name ? "Profile picture of " + p.name : "Your profile picture");
  }
  function resizeImage(file, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var s = 192, c = document.createElement("canvas"); c.width = c.height = s; var g = c.getContext("2d"), m = Math.min(img.width, img.height);
        g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); cb(c.toDataURL("image/jpeg", .82));
      };
      img.onerror = function () { cb(null); }; img.src = r.result;
    };
    r.onerror = function () { cb(null); }; r.readAsDataURL(file);
  }
  function ago(ts) { var d = Math.floor((Date.now() - ts) / 86400000); return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d + " days ago"; }
  function renderProfile() {
    var p = prof(); $("#pName").value = p.name; $("#pBio").value = p.bio; $("#pBioCount").textContent = p.bio.length + "/160"; paintAvatar();
    var ent = A.entries(), mine = S.mine || [];
    var tile = function (n, l) { return h("div", { class: "stat" }, h("b", { text: String(n) }), h("span", { text: l })); };
    var st = $("#pStats"); st.textContent = "";
    var streak = 0, d = new Date(); if (!S.checkins[A.ymd(d)]) d.setDate(d.getDate() - 1); while (S.checkins[A.ymd(d)]) { streak++; d.setDate(d.getDate() - 1); }
    st.appendChild(tile(ent.length, "check-ins")); st.appendChild(tile(streak, "night streak")); st.appendChild(tile(mine.length, "lanterns released")); st.appendChild(tile(S.xp || 0, "quest points"));
    var items = [];
    ent.forEach(function (e) { items.push({ ts: e.ts || new Date(e.date).getTime(), mood: e.mood, title: "Check-in: " + (MOODNAME[e.mood] || ""), sub: (e.tags || []).join(", ") || (e.sleep != null ? e.sleep + " h sleep" : ""), date: e.date }); });
    mine.forEach(function (m) { items.push({ ts: m.ts, mood: 0, title: "Released a lantern: " + m.tag, sub: m.text.length > 90 ? m.text.slice(0, 90) + "…" : m.text, date: new Date(m.ts).toISOString().slice(0, 10) }); });
    items.sort(function (a, b) { return b.ts - a.ts; });
    var ul = $("#pHistory"); ul.textContent = "";
    if (!items.length) ul.appendChild(h("li", { class: "empty" }, h("b", { text: "Nothing here yet" }), "Do a check-in or release a lantern and it will show up here."));
    items.slice(0, 30).forEach(function (x) { ul.appendChild(h("li", {}, h("i", { style: "background:" + (MOODCOL[x.mood] || "var(--accent)") }), h("div", {}, h("b", { text: x.title }), x.sub ? h("small", { text: x.sub }) : null), h("time", { text: x.date + " · " + ago(x.ts) }))); });
  }
  function buildProfile() {
    $("#profileForm").addEventListener("submit", function (e) {
      e.preventDefault(); var p = prof(); p.name = $("#pName").value.trim().slice(0, 24); p.bio = $("#pBio").value.trim().slice(0, 160); store.set("profile", p);
      $("#pMsg").textContent = "Saved."; paintAvatar(); HL.sfx("star");
    });
    $("#pBio").addEventListener("input", function (e) { $("#pBioCount").textContent = e.target.value.length + "/160"; });
    $("#avatarFile").addEventListener("change", function (e) {
      var f = e.target.files[0]; if (!f) return;
      resizeImage(f, function (url) { if (!url) { $("#pMsg").textContent = "That file could not be read as a picture."; return; } var p = prof(); p.avatar = url; store.set("profile", p); paintAvatar(); $("#pMsg").textContent = "Picture saved on this device."; });
      e.target.value = "";
    });
    $("#avatarClear").addEventListener("click", function () { var p = prof(); p.avatar = ""; store.set("profile", p); paintAvatar(); });
    $("#shareWeek").addEventListener("click", shareWeek);
    $("#shareInvite").addEventListener("click", shareInvite);
  }

  /* sharing: a picture or a link, only when the student asks */
  function sharePrep(w, hh) {
    var c = document.createElement("canvas"); c.width = w; c.height = hh; var g = c.getContext("2d");
    var bg = g.createLinearGradient(0, 0, 0, hh); bg.addColorStop(0, "#060d38"); bg.addColorStop(.7, "#1c2a7a"); bg.addColorStop(1, "#ff9a62"); g.fillStyle = bg; g.fillRect(0, 0, w, hh);
    for (var i = 0; i < 70; i++) { g.fillStyle = "rgba(255,243,226," + (.25 + Math.random() * .6) + ")"; g.beginPath(); g.arc(Math.random() * w, Math.random() * hh * .7, Math.random() * 2.2 + .4, 0, 6.3); g.fill(); }
    return { c: c, g: g };
  }
  function lanternShape(g, cx, cy, s) {
    g.save(); g.translate(cx, cy); g.scale(s, s);
    var gr = g.createLinearGradient(0, -60, 0, 60); gr.addColorStop(0, "#FFE29A"); gr.addColorStop(1, "#FF8F70");
    g.fillStyle = "#C58B3B"; g.fillRect(-26, -72, 52, 14); g.fillRect(-26, 58, 52, 14);
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 52, 64, 0, 0, 6.3); g.fill();
    g.strokeStyle = "rgba(120,40,40,.3)"; g.lineWidth = 2; [-26, 0, 26].forEach(function (x) { g.beginPath(); g.ellipse(0, 0, Math.abs(x) + 1, 64, 0, 0, 6.3); g.stroke(); });
    g.restore();
  }
  function wrapText(g, text, x, y, maxW, lh, maxLines) {
    var words = text.split(/\s+/), line = "", lines = [];
    words.forEach(function (w) { var t = line ? line + " " + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…"; }
    lines.forEach(function (l, i) { g.fillText(l, x, y + i * lh); }); return lines.length;
  }
  function sendBlob(canvas, name, text, msgEl) {
    canvas.toBlob(function (blob) {
      var file = null; try { file = new File([blob], name, { type: "image/png" }); } catch (e) {}
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], text: text }).catch(function () {}); msgEl.textContent = "Opened your share menu.";
      } else {
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        msgEl.textContent = "Picture saved to your downloads. Send it to a friend.";
      }
    }, "image/png");
  }
  function shareWeek() {
    var W = 1080, H = 1350, o = sharePrep(W, H), g = o.g, p = prof(), msg = $("#shareMsg");
    lanternShape(g, W / 2, 250, 2.2);
    g.textAlign = "center"; g.fillStyle = "#fff3e2"; g.font = "700 74px 'Imbue', Georgia, serif"; g.fillText((p.name ? p.name + "'s" : "My") + " week", W / 2, 520);
    g.font = "400 34px 'Instrument Sans', sans-serif"; g.fillStyle = "#dde1fb"; g.fillText("Inner weather, day by day", W / 2, 575);
    var days = [], d = new Date(); d.setDate(d.getDate() - 6);
    for (var i = 0; i < 7; i++) { days.push(new Date(d)); d.setDate(d.getDate() + 1); }
    var n = 0, tot = 0;
    days.forEach(function (day, i) {
      var e = S.checkins[A.ymd(day)], x = 150 + i * 130, y = 720;
      g.beginPath(); g.arc(x, y, 46, 0, 6.3); g.fillStyle = e ? MOODCOL[e.mood] : "rgba(255,243,226,.14)"; g.fill();
      if (e) { n++; tot += e.mood; }
      g.fillStyle = "#dde1fb"; g.font = "500 28px 'Instrument Sans', sans-serif"; g.fillText(day.toLocaleDateString("en-GB", { weekday: "short" }), x, y + 90);
    });
    g.fillStyle = "#fff3e2"; g.font = "700 56px 'Imbue', Georgia, serif";
    g.fillText(n ? n + (n === 1 ? " check-in this week" : " check-ins this week") : "A fresh sky this week", W / 2, 960);
    if (n) { g.font = "400 36px 'Instrument Sans', sans-serif"; g.fillStyle = "#dde1fb"; g.fillText("Average weather: " + MOODNAME[Math.round(tot / n)], W / 2, 1020); }
    g.fillStyle = "#ffd98a"; g.font = "700 50px 'Imbue', Georgia, serif"; g.fillText("Heart Lantern 心燈", W / 2, 1230);
    g.fillStyle = "#dde1fb"; g.font = "400 30px 'Instrument Sans', sans-serif"; g.fillText("A quiet place for students. No sign-up.", W / 2, 1280);
    sendBlob(o.c, "my-week-heart-lantern.png", "My week on Heart Lantern: " + location.origin + location.pathname, msg);
  }
  function shareLantern(x, msgEl) {
    var W = 1080, H = 1350, o = sharePrep(W, H), g = o.g;
    lanternShape(g, W / 2, 230, 1.9);
    g.textAlign = "center"; g.fillStyle = "#ffd98a"; g.font = "600 38px 'Instrument Sans', sans-serif"; g.fillText(x.tag + " lantern", W / 2, 440);
    g.fillStyle = "#fff3e2"; g.font = "500 54px 'Imbue', Georgia, serif"; wrapText(g, "“" + x.text + "”", W / 2, 540, 860, 76, 9);
    g.fillStyle = "#ffd98a"; g.font = "700 50px 'Imbue', Georgia, serif"; g.fillText("Heart Lantern 心燈", W / 2, 1230);
    g.fillStyle = "#dde1fb"; g.font = "400 30px 'Instrument Sans', sans-serif"; g.fillText("Say it to the sky. No sign-up.", W / 2, 1280);
    sendBlob(o.c, "lantern-heart-lantern.png", "A lantern from Heart Lantern: " + location.origin + location.pathname, msgEl);
  }
  function shareInvite() {
    var url = location.origin + location.pathname, text = "I have been using Heart Lantern, a calm, anonymous space for students to check in and find support. No sign-up.";
    if (navigator.share) navigator.share({ title: "Heart Lantern 心燈", text: text, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + " " + url).then(function () { $("#shareMsg").textContent = "Invite copied. Paste it into a chat."; }, function () { $("#shareMsg").textContent = url; });
    else $("#shareMsg").textContent = url;
  }
  /* add a share button to every open lantern */
  function watchLanterns() {
    var body = $("#lanternBody");
    new MutationObserver(function () {
      var row = $(".row", body); if (!row || $(".share-btn", row)) return;
      var text = $(".lantern-big", body), tag = $(".tag", body); if (!text) return;
      var note = h("span", { class: "fine", role: "status" });
      var b = h("button", { type: "button", class: "btn btn-ghost share-btn", text: "Share as picture", onclick: function () { shareLantern({ text: text.textContent, tag: tag ? tag.textContent : "Lantern" }, note); } });
      row.insertBefore(b, row.lastChild); row.appendChild(note);
    }).observe(body, { childList: true });
  }

  /* ================= routing hook + boot ================= */
  HL.onView = function (name) { if (name === "profile") renderProfile(); };
  buildSound(); buildAdvice(); paintDir(); buildProfile(); watchLanterns();
  $("#ritualBreathe").addEventListener("click", function () { HL.openBreath(1); });
  if (!$("#v-profile").hidden) renderProfile();
})();
