/* Heart Lantern 心燈 - toolkit: self-check, worry sorter, reframer, sounds, wind-down, support plan.
   Everything here stays in this browser. Nothing is sent to a server. */
(function () {
  "use strict";
  var A = HL.app, h = A.h, store = A.store;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function safety(boxId, text) {
    var box = $(boxId), hit = A.CRISIS.test(text);
    if (hit && box.hidden) { box.textContent = ""; box.appendChild(A.crisisCard()); }
    box.hidden = !hit;
    return hit;
  }

  /* ---------- tabs ---------- */
  var TOOLS = [["check", "Self-check"], ["worry", "Worry sorter"], ["reframe", "Thought reframer"], ["sounds", "Quiet sounds"], ["sleep", "Wind-down"], ["plan", "Support plan"]];
  var tabs = $("#kitTabs");
  TOOLS.forEach(function (t) {
    var b = h("button", { type: "button", role: "tab", id: "tab-" + t[0], "aria-controls": "tool-" + t[0], text: t[1] });
    b.addEventListener("click", function () { history.replaceState(null, "", "#toolkit/" + t[0]); HL.showTool(t[0]); });
    tabs.appendChild(b); $("#tool-" + t[0]).setAttribute("aria-labelledby", "tab-" + t[0]);
  });
  tabs.addEventListener("keydown", function (e) {
    var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); var all = $$("button", tabs), n = all[(all.indexOf(document.activeElement) + d + all.length) % all.length]; n.focus(); n.click();
  });
  HL.showTool = function (name) {
    if (!TOOLS.some(function (t) { return t[0] === name; })) name = "check";
    TOOLS.forEach(function (t) {
      var on = t[0] === name; $("#tool-" + t[0]).hidden = !on;
      var b = $("#tab-" + t[0]); b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      if (on) tabs.scrollLeft = b.offsetLeft - tabs.offsetLeft - 16;
    });
  };

  /* ---------- PHQ-4 ---------- */
  var ITEMS = ["Feeling nervous, anxious or on edge", "Not being able to stop or control worrying", "Little interest or pleasure in doing things", "Feeling down, depressed, or hopeless"];
  var OPTS = ["Not at all", "Several days", "More than half the days", "Nearly every day"];
  var form = $("#phqForm");
  ITEMS.forEach(function (q, i) {
    var fs = h("fieldset", { class: "q" }, h("legend", { text: q })), row = h("div", { class: "opts" });
    OPTS.forEach(function (o, v) { row.appendChild(h("label", {}, h("input", { type: "radio", name: "q" + i, value: v }), h("span", { text: o }))); });
    fs.appendChild(row); form.appendChild(fs);
  });
  form.appendChild(h("div", { class: "row" }, h("button", { class: "btn btn-primary", type: "submit", text: "See my result" }), h("span", { class: "fine", id: "phqMsg", role: "status" })));
  function history4() {
    var list = store.get("phq", []); if (!list.length) return null;
    return h("div", { class: "past" }, h("h4", { text: "Your earlier scores" }), h("ul", {}, ...list.slice(-5).reverse().map(function (r) { return h("li", { text: r.date + ": " + r.total + " out of 12" }); })),
      h("button", { type: "button", class: "btn btn-sm btn-ghost", text: "Clear these scores", onclick: function () { store.set("phq", []); $("#phqResult").textContent = ""; form.reset(); } }));
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = ITEMS.map(function (_, i) { var c = form.querySelector('input[name="q' + i + '"]:checked'); return c ? Number(c.value) : null; });
    if (v.indexOf(null) >= 0) { $("#phqMsg").textContent = "Answer all four first."; return; }
    $("#phqMsg").textContent = "";
    var anx = v[0] + v[1], low = v[2] + v[3], total = anx + low;
    var band = total <= 2 ? "in the minimal range" : total <= 5 ? "in the mild range" : total <= 8 ? "in the moderate range" : "in the severe range";
    var flag = anx >= 3 || low >= 3 || total >= 6;
    var advice = flag ? "This is worth talking through with a counsellor or doctor soon. A score cannot tell you why you feel this way, but a person can help you work it out."
      : total >= 3 ? "Some things are weighing on you. Try a tool here, tell someone you trust, and check again in two weeks. You can see a counsellor at any score."
      : "Not much showed up in these four questions. If something still feels wrong, trust that and talk to someone.";
    var out = $("#phqResult"); out.textContent = "";
    var box = h("div", { class: "result" },
      h("p", { class: "score" }, h("b", { text: String(total) }), h("span", { text: "out of 12, " + band })),
      h("p", { text: "Anxiety questions: " + anx + " of 6. Low mood questions: " + low + " of 6. A 3 or more on either is a reason to look closer." }),
      h("p", { text: advice }),
      h("div", { class: "row" }, h("a", { class: "btn" + (flag ? " btn-primary" : ""), href: "#library", text: "Find a person to talk to" })));
    out.appendChild(box);
    var list = store.get("phq", []); list.push({ date: A.ymd(new Date()), total: total }); store.set("phq", list.slice(-20));
    var past = history4(); if (past) out.appendChild(past);
  });

  /* ---------- worry sorter ---------- */
  var wt = $("#worryText"), next = $("#worryNext");
  function renderWorries() {
    var ul = $("#worryList"), list = store.get("worries", []); ul.textContent = "";
    if (!list.length) ul.appendChild(h("li", { class: "fine", text: "Nothing yet. Steps you add will wait here." }));
    list.forEach(function (w) {
      var done = h("button", { type: "button", "aria-pressed": String(!!w.done) }, h("strong", { text: w.step }), h("small", { text: "For: " + w.worry }));
      done.addEventListener("click", function () { w.done = !w.done; store.set("worries", list); renderWorries(); });
      var del = h("button", { type: "button", class: "x", "aria-label": "Remove step: " + w.step, text: "Remove", onclick: function () { store.set("worries", list.filter(function (y) { return y.id !== w.id; })); renderWorries(); } });
      ul.appendChild(h("li", { class: "two" }, done, del));
    });
  }
  function need() { if (wt.value.trim().length < 3) { next.textContent = ""; next.appendChild(h("p", { class: "fine", text: "Write the worry first." })); return false; } return !safety("#worryCrisis", wt.value); }
  wt.addEventListener("input", function () { $("#worryCrisis").hidden = true; });
  $("#worryCan").addEventListener("click", function () {
    if (!need()) return; next.textContent = "";
    var inp = h("input", { type: "text", id: "stepText", maxlength: "140", placeholder: "e.g. Email the TA about question 3" });
    var f = h("form", { class: "next" }, h("div", { class: "field" }, h("label", { for: "stepText", text: "What is the smallest first step?" }), inp), h("button", { class: "btn btn-primary", type: "submit", text: "Add this step" }));
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (!inp.value.trim()) { inp.focus(); return; }
      if (safety("#worryCrisis", inp.value)) return;
      var list = store.get("worries", []); list.unshift({ id: Date.now(), worry: wt.value.trim(), step: inp.value.trim() }); store.set("worries", list.slice(0, 20));
      wt.value = ""; next.textContent = ""; next.appendChild(h("p", { class: "fine", text: "Added. The worry has a plan now." })); renderWorries();
    });
    next.appendChild(f); inp.focus();
  });
  $("#worryCant").addEventListener("click", function () {
    if (!need()) return; next.textContent = "";
    var paper = h("div", { class: "drift", "aria-hidden": "true" }, h("div", { class: "lantern glow" }, h("span", { class: "cap t" }), h("span", { class: "paper" }, h("span", { class: "snip", text: wt.value.trim() })), h("span", { class: "cap b" }), h("span", { class: "tassel" })));
    next.appendChild(paper);
    next.appendChild(h("p", { text: "Letting it float. It may come back, and that is normal. When it does, breathe out slowly and return to what is in front of you." }));
    wt.value = ""; A.award("breathe");
  });
  renderWorries();

  /* ---------- thought reframer ---------- */
  var RF = ["rf1", "rf2", "rf3", "rf4"];
  function renderReframes() {
    var box = $("#reframeList"), list = store.get("reframes", []); box.textContent = "";
    list.forEach(function (r) {
      box.appendChild(h("blockquote", {}, h("s", { text: r.thought }), h("p", { text: r.fair }),
        h("button", { type: "button", class: "x", text: "Delete", onclick: function () { store.set("reframes", list.filter(function (y) { return y.id !== r.id; })); renderReframes(); } })));
    });
  }
  $("#reframeForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = RF.map(function (id) { return $("#" + id).value.trim(); }), msg = $("#reframeMsg");
    if (safety("#reframeCrisis", v.join(" "))) { msg.textContent = ""; return; }
    if (!v[0] || !v[3]) { msg.textContent = "Fill in the first and last boxes."; return; }
    var list = store.get("reframes", []); list.unshift({ id: Date.now(), thought: v[0], fair: v[3] }); store.set("reframes", list.slice(0, 10));
    e.target.reset(); msg.textContent = "Kept. Read it again when the old thought returns."; renderReframes();
  });
  renderReframes();

  /* ---------- sounds, synthesised with Web Audio ---------- */
  var ctx = null, live = {};
  function noise(kind) {
    var len = ctx.sampleRate * 6, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { var w = Math.random() * 2 - 1; if (kind === "brown") { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * .6; }
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  }
  function filt(type, f, q) { var x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; }
  function chain() { for (var i = 0; i < arguments.length - 1; i++) arguments[i].connect(arguments[i + 1]); }
  var SOUNDS = {
    rain: { name: "Rain", make: function (out) { var a = noise("white"); chain(a, filt("highpass", 600), filt("lowpass", 5200), out); a.start(); return function () { a.stop(); }; } },
    waves: { name: "Slow waves", make: function (out) {
      var a = noise("brown"), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      g.gain.value = .6; lfo.frequency.value = .1; depth.gain.value = .45; chain(lfo, depth); depth.connect(g.gain);
      chain(a, filt("lowpass", 900), g, out); a.start(); lfo.start(); return function () { a.stop(); lfo.stop(); }; } },
    hum: { name: "Brown noise", make: function (out) { var a = noise("brown"); chain(a, filt("lowpass", 500), out); a.start(); return function () { a.stop(); }; } },
    chimes: { name: "Wind chimes", make: function (out) {
      var timer, notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      (function ring() {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
        o.frequency.value = notes[Math.floor(Math.random() * notes.length)];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 3.5);
        chain(o, g, out); o.start(t); o.stop(t + 3.6); timer = setTimeout(ring, 900 + Math.random() * 2600);
      })();
      return function () { clearTimeout(timer); }; } }
  };
  function stop(k) { var s = live[k]; if (!s) return; s.stop(); s.out.disconnect(); delete live[k]; paintMixer(); }
  function start(k) {
    try { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); }
    catch (e) { $("#soundMsg").textContent = "This browser cannot play generated sound."; return; }
    var out = ctx.createGain(); out.gain.value = $("#vol-" + k).value / 100 * .5; out.connect(ctx.destination);
    live[k] = { out: out, stop: SOUNDS[k].make(out) }; paintMixer();
  }
  function paintMixer() {
    Object.keys(SOUNDS).forEach(function (k) { var b = $("#snd-" + k), on = !!live[k]; b.setAttribute("aria-pressed", String(on)); $("small", b).textContent = on ? "Playing" : "Off"; });
  }
  Object.keys(SOUNDS).forEach(function (k) {
    var b = h("button", { type: "button", id: "snd-" + k, "aria-pressed": "false" }, h("b", { text: SOUNDS[k].name }), h("small", { text: "Off" }));
    b.addEventListener("click", function () { if (live[k]) stop(k); else start(k); });
    var v = h("input", { type: "range", id: "vol-" + k, min: "0", max: "100", value: "50", "aria-label": SOUNDS[k].name + " volume" });
    v.addEventListener("input", function () { if (live[k]) live[k].out.gain.value = v.value / 100 * .5; });
    $("#mixer").appendChild(h("div", { class: "channel" }, b, v));
  });
  $("#soundStop").addEventListener("click", function () { Object.keys(live).forEach(stop); });

  /* ---------- wind-down ---------- */
  function clock(min) { min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0"); }
  function paintSleep() {
    var p = $("#wake").value.split(":"), ol = $("#timeline"); ol.textContent = "";
    if (p.length < 2) return;
    var wake = Number(p[0]) * 60 + Number(p[1]), bed = wake - Number($("#hours").value) * 60;
    [[bed - 480, "Last coffee or strong tea. Our rule of thumb is eight hours before bed."], [bed - 60, "Finish studying. Write tomorrow's first task on paper."], [bed - 30, "Phone away and lights low."], [bed, "In bed. Breathe out longer than you breathe in."], [wake, "Wake up. Try to keep this time on weekends too."]].forEach(function (s) {
      ol.appendChild(h("li", {}, h("time", { text: clock(s[0]) }), h("span", { text: s[1] })));
    });
    store.set("wake", { w: $("#wake").value, h: $("#hours").value });
  }
  var w = store.get("wake", null); if (w) { $("#wake").value = w.w; $("#hours").value = w.h; }
  $("#wake").addEventListener("input", paintSleep); $("#hours").addEventListener("change", paintSleep); paintSleep();

  /* ---------- support plan ---------- */
  var SP = ["sp1", "sp2", "sp3", "sp4", "sp5"], saved = store.get("support", {});
  SP.forEach(function (id) {
    var el = $("#" + id); el.value = saved[id] || "";
    el.addEventListener("input", function () { saved[id] = el.value; store.set("support", saved); $("#planMsg").textContent = "Saved."; safety("#planCrisis", SP.map(function (i) { return $("#" + i).value; }).join(" ")); });
  });
  $("#planPrint").addEventListener("click", function () { document.body.classList.add("printing"); window.print(); });
  window.addEventListener("afterprint", function () { document.body.classList.remove("printing"); });
  $("#planDownload").addEventListener("click", function () {
    var text = "My support plan (Heart Lantern)\n\n" + SP.map(function (id) { return $('label[for="' + id + '"]').textContent + ":\n" + ($("#" + id).value || "-") + "\n"; }).join("\n") + "\n" + $(".plan-lines").textContent + "\n";
    var a = h("a", { href: URL.createObjectURL(new Blob([text], { type: "text/plain" })), download: "my-support-plan.txt" }); document.body.appendChild(a); a.click(); a.remove();
  });

  HL.showTool(HL.tool);
})();
