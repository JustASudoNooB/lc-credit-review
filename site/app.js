"use strict";
const D = __DATA__;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], still = matchMedia("(prefers-reduced-motion:reduce)").matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pc = (v, d = 1) => (v * 100).toFixed(d) + "%", big = n => Math.round(n).toLocaleString("en-US"), usd = n => "$" + big(n);
function pen(c) { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(c.offsetHeight * d), W = c.offsetWidth; if (c.width !== Math.round(W * d) || c.height !== h) { c.width = Math.round(W * d); c.height = h; } const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, c.offsetHeight); g.lineJoin = g.lineCap = "round"; return [g, W, c.offsetHeight]; }
const INK = "#1d1b19", RED = "#b3201c", BLUE = "#1f3f8f";

/* ---------- the desk ---------- */
const G = D.groups.rows.map(r => { const o = {}; D.groups.cols.forEach((c, k) => { o[c] = r[k]; }); o.rate_bad = o.bad / o.n; return o; });
const SUB = r => "ABCDEFG"[Math.floor((Math.round(r) - 1) / 5)] + ((Math.round(r) - 1) % 5 + 1);
const JUDGE = [["you", "You"], ["grade", "Lender's grade"], ["score", "Scorecard"], ["trees", "Boosted trees"], ["overlay", "Grade + scorecard"]], tally = { you: 0, grade: 0, score: 0, trees: 0, overlay: 0, n: 0 };
let pair = [], open_ = false; const seen = new Set();
const clear = (a, b) => { const d = Math.abs(a.rate_bad - b.rate_bad), s = Math.sqrt(a.rate_bad * (1 - a.rate_bad) / a.n + b.rate_bad * (1 - b.rate_bad) / b.n), r = Math.max(a.rate_bad, b.rate_bad) / Math.min(a.rate_bad, b.rate_bad); return d > 2.5 * s && r > 1.35 && r < 2.8; };
function trap() {                                      // first pair: the safer-looking credit score belongs to the worse group
  let best = null; for (let i = 0; i < 200; i++) for (let j = 0; j < i; j++) { const [a, b] = G[i].rate_bad > G[j].rate_bad ? [G[i], G[j]] : [G[j], G[i]]; if (!clear(a, b) || a.fico < b.fico + 5 || a.income < b.income) continue; const v = Math.min(a.n, b.n) * (a.rate_bad - b.rate_bad); if (!best || v > best[0]) best = [v, a, b]; } return best && [best[1], best[2]];
}
function deal(first) {
  if (first) pair = trap(); if (!first || !pair) do pair = [G[Math.random() * G.length | 0], G[Math.random() * G.length | 0]]; while (pair[0] === pair[1] || !clear(...pair) || seen.has(pair[0]) || seen.has(pair[1]));
  if (first ? false : Math.random() < .5) pair.reverse(); pair.forEach(p => seen.add(p)); if (seen.size > G.length * .6) seen.clear(); open_ = true;
  $("#forms").classList.remove("done"); $("#next").disabled = true; $("#next").style.opacity = .45;
  $("#forms").innerHTML = pair.map((p, k) => {
    const c = [["Wants to borrow", usd(p.amount)], ["Yearly income", usd(p.income)], ["Purpose", "to " + p.purpose.replace(/^other$/, "cover something else"), 1], ["Credit score", big(p.fico)], ["Debt payments", pc(p.dti / 100, 0) + " of income"], ["Home", p.home, 1], ["Card limits used", p.util == null ? "not given" : pc(p.util / 100, 0)], ["Credit history", Math.round(p.hist / 12) + " years"], ["Asked for credit", ["not lately", "once lately", "twice or more"][p.inq]], ["Same job for", p.job == null ? "not given" : p.job >= 10 ? "10+ years" : p.job < 1 ? "under a year" : p.job + (p.job === 1 ? " year" : " years")]];
    return `<div class="form" data-k="${k}"><h3>Form ${"AB"[k]}<span>typed from ${big(p.n)} real loans</span></h3><dl>${c.map(([t, v, w], i) => `<div class="${w ? "w" : c.slice(0, i).filter(q => !q[2]).length % 2 ? "" : "l"}"><dt>${t}</dt><dd>${v}</dd></div>`).join("")}</dl><div class="office"><span>For office use</span><button class="typed s">Form ${"AB"[k]} is the worse bet</button><p class="said"></p></div></div>`;
  }).join("");
  $$(".form").forEach(f => { f.onclick = e => judge(+f.dataset.k, e.target.closest("button") && !e.detail ? null : e, f); });
}
function judge(k, e, f) {
  if (!open_) return; open_ = false; const b = f.getBoundingClientRect(), worse = pair[0].rate_bad > pair[1].rate_bad ? 0 : 1, onBtn = !e || e.target.closest("button");
  const x = onBtn ? 58 : clamp((e.clientX - b.left) / b.width * 100, 30, 70), y = onBtn ? 56 : clamp((e.clientY - b.top) / b.height * 100, 16, 66);
  const o = $("#desk").getBoundingClientRect(), t = $("#tool"), tw = t.getBoundingClientRect().width || 112, tx = b.left - o.left + b.width * x / 100 - tw / 2, ty = b.top - o.top + b.height * y / 100 - tw * 1.2;
  t.classList.remove("fast"); put(tx, ty - 16); setTimeout(() => { t.classList.add("down"); put(tx, ty + 6); }, still ? 0 : 230);
  setTimeout(() => { f.insertAdjacentHTML("beforeend", `<div class="stamp mine" style="--x:${x}%;--y:${y}%">Bad risk</div>`); t.classList.remove("down"); rest(); }, still ? 0 : 310);
  setTimeout(() => {
    tally.n++; const hit = m => m === "you" ? k === worse : (pair[0][m] > pair[1][m] ? 0 : 1) === worse; JUDGE.forEach(([m]) => { if (hit(m)) tally[m]++; });
    $("#forms").classList.add("done"); $$(".form").forEach((q, j) => { const p = pair[j]; q.querySelector(".office").insertAdjacentHTML("beforeend", `<div class="stamp res ${j === worse ? "" : "blue"}" style="--r:${j ? 3 : -4}deg">${pc(p.rate_bad, 0)} went bad</div>`); q.querySelector(".said").innerHTML = `Lender's grade <b>${SUB(p.grade)}</b>, scorecard <b>${Math.round(p.points)}</b>, boosted trees <b>${pc(p.trees, 0)}</b>, grade + scorecard <b>${pc(p.overlay, 0)}</b>`; });
    marks(); const w = pair[worse], s = pair[1 - worse];
    $("#talk").textContent = (k === worse ? "Right. " : "It was the other one. ") + `Form ${"AB"[worse]}: ${pc(w.rate_bad)} of ${big(w.n)} loans went bad, against ${pc(s.rate_bad)} of ${big(s.n)}. ` + (tally.n < 2 ? "Even on the worse form, most people paid." : tally.n < 4 ? "The models rarely miss on whole groups. On single loans the best of them is right 69 times in 100." : `You are right ${pc(tally.you / tally.n, 0)} of the time. A coin gets 50%.`);
    $("#next").disabled = false; $("#next").style.opacity = 1;
  }, still ? 0 : 860);
}
function marks() {
  $("#tally").innerHTML = JUDGE.map(([m, n], r) => { const h = tally[m]; let d = ""; for (let k = 0; k < Math.min(h, 25); k++) { const g = Math.floor(k / 5), i = k % 5, x = g * 27 + i * 5.6 + 3, j = Math.sin(k * 7 + r * 3); d += i < 4 ? `M${x + j * .7} ${2 + j}L${x - j * .6} ${26 - j}` : `M${g * 27 - 2} ${22 + j}L${g * 27 + 24} ${5 - j}`; } return `<tr><td>${n}</td><td><svg viewBox="0 0 135 28" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path d="${d}" stroke="${m === "you" ? RED : "#4b4b4b"}" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg></td><td>${tally.n ? h + "/" + tally.n : ""}</td></tr>`; }).join("");
}
$("#next").onclick = () => deal(); const put = (x, y) => { const t = $("#tool"); t.style.setProperty("--tx", x + "px"); t.style.setProperty("--ty", y + "px"); };
function rest() { const p = $(".pad").getBoundingClientRect(), o = $("#desk").getBoundingClientRect(), t = $("#tool"); if (!p.width) return put(o.width - 92, 20); put(p.left - o.left + p.width / 2 - 56, p.top - o.top - 106); }
$("#forms").addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !open_) return; const o = $("#desk").getBoundingClientRect(), t = $("#tool"); t.classList.add("fast"); put(e.clientX - o.left - 56, e.clientY - o.top - 160); });
$("#forms").addEventListener("pointerleave", () => { if (open_) { $("#tool").classList.remove("fast"); rest(); } });
$("#talk").textContent = "Click a form, or use the button under it, to stamp it as the worse bet. Nothing is timed.";

/* ---------- score sheet ---------- */
const FACT = 20 / Math.LN2, OFF = 600 - FACT * Math.log(50), P = D.points, two = l => { const n = l.match(/-?[\d.]+(e\+\d+)?/g).map(Number); return l[0] === "<" ? [null, n[0]] : l[0] === ">" ? [n[0], null] : n; };
const range = (l, f, plus = 0) => { const [a, b] = two(l); return a == null ? f(b) + " or less" : b == null ? "over " + f(a) : f(a + plus) + " to " + f(b); }, count = l => { const [a, b] = two(l); return b == null ? a + 1 + " or more" : b === 0 ? "none" : String(b); };
const QS = [["fico", "Credit score (FICO)", "Credit score", l => range(l, v => big(v), 1), 3], ["annual_inc", "Yearly income", "Income", l => range(l, v => usd(Math.round(v / 100) * 100)), 4], ["dti", "Debt payments, share of income", "Debt load", l => range(l, v => v.toFixed(0) + "%"), 3], ["loan_to_income", "This loan, share of yearly income", "Loan size", l => range(l, v => (v * 100).toFixed(0) + "%"), 3], ["inq_last_6mths", "Applications for credit in six months", "Applications", count, 1], ["purpose", "The loan is for", "Purpose", (l, k) => ["cards or a car", "home or a big purchase", "consolidating debts", "something else"][k], 2], ["home_ownership", "Home", "Home", (l, k) => ["mortgage", "owned outright", "rented"][k], 2], ["mort_acc", "Mortgages ever held", "Mortgages", count, 0], ["credit_hist_months", "Credit history", "History", l => range(l, v => (v / 12).toFixed(0)) + " years", 3], ["revol_util", "Card limits in use", "Card use", l => range(l, v => v.toFixed(0) + "%"), 4]];
const pick = {}; QS.forEach(q => { q.push(P[q[0]].filter(b => b[0] !== "MISSING")); pick[q[0]] = q[4]; });
$("#qs").innerHTML = QS.map(([f, n, , fm, d, b]) => `<div class="q"><label for="q_${f}">${n}</label><b id="v_${f}"></b><input type="range" id="q_${f}" min="0" max="${b.length - 1}" value="${d}"></div>`).join("");
QS.forEach(([f]) => { $("#q_" + f).oninput = e => { pick[f] = +e.target.value; score(f); }; });
$("#hund").innerHTML = "<i></i>".repeat(100); const slips = $$("#hund i");
function score(hot) {
  let t = 0; $("#tape").innerHTML = QS.map(([f, , s, fm, , b]) => { const x = b[pick[f]]; t += x[1]; $("#v_" + f).textContent = fm(x[0], pick[f]); $("#q_" + f).setAttribute("aria-valuetext", fm(x[0], pick[f])); return `<div class="${f === hot ? "hot" : ""}"><span>${s}</span><span>${x[1].toFixed(1)}</span></div>`; }).join("") + `<div class="tot"><span>Total</span><span>${t.toFixed(1)}</span></div>`;
  if (hot && !still) { const e = $("#tape"); e.classList.remove("feed"); void e.offsetWidth; e.classList.add("feed"); }
  const p = 1 / (1 + Math.exp((t - OFF) / FACT)), n = Math.round(p * 100), H = D.hist, k = clamp(Math.floor((t - H.from) / H.step), 0, H.good.length - 1); let g = 0, b = 0, lo = 0, all = 0;
  H.good.forEach((v, i) => { all += v + H.bad[i]; if (i < k) lo += v + H.bad[i]; if (Math.abs(i - k) < 2) { g += v; b += H.bad[i]; } });
  $("#pts").textContent = Math.round(t); slips.forEach((s, i) => s.classList.toggle("x", i < n)); $("#hund").setAttribute("aria-label", n + " in 100 expected to go bad");
  const real = b / (g + b); $("#odds").textContent = `The scorecard expects ${n} in 100 borrowers like this to go bad. In 2015, loans near this score went bad ${Math.round(real * 100)} times in 100. ${Math.round(lo / all * 100)}% of that year's loans scored lower.`; histo(t);
}
function histo(t) {
  const [g, w, h] = pen($("#hist")), H = D.hist, n = H.good.length, m = Math.max(...H.good.map((v, i) => v + H.bad[i])), u = w / n, b0 = h - 24; H.good.forEach((v, i) => { const a = v / m * (b0 - 26), r = H.bad[i] / m * (b0 - 26); g.fillStyle = "#fffdf0"; g.strokeStyle = "#8a7c2d"; g.lineWidth = 1; g.fillRect(i * u + 1, b0 - a - r, u - 2, a); g.strokeRect(i * u + 1, b0 - a - r, u - 2, a); g.fillStyle = RED; g.fillRect(i * u + 1, b0 - r, u - 2, r); });
  g.fillStyle = INK; g.fillRect(0, b0, w, 1.5); g.font = "400 14px AN"; for (const s of [500, 550, 600]) { g.textAlign = "center"; g.fillText(s, (s - H.from) / H.step * u, h - 7); } const x = clamp((t - H.from) / H.step * u, 4, w - 4); g.fillStyle = BLUE; g.fillRect(x - 1.5, 20, 3, b0 - 20); g.textAlign = x > w * .7 ? "right" : "left"; g.font = "700 15px AN"; g.fillText("this applicant", x + (x > w * .7 ? -7 : 7), 30);
}

/* ---------- cut-off ---------- */
const WHO = [["grade", "Lender's grade"], ["score", "Scorecard"], ["trees", "Boosted trees"]]; let who = "grade", line_ = 80;
$("#who").innerHTML = WHO.map(([k, n]) => `<button data-k="${k}" aria-pressed="${k === who}">${n}</button>`).join(""); $$("#who button").forEach(b => b.onclick = () => { who = b.dataset.k; $$("#who button").forEach(x => x.setAttribute("aria-pressed", x === b)); cutoff(); });
let shown = null, craf = 0;
function cutoff() {
  const C = D.cut[who], R = C.rows[line_ - 30], best = C.rows.reduce((m, r, k) => r[2] > C.rows[m][2] ? k : m, 0), A = C.rows[70];
  $("#cutn").innerHTML = [[big(R[0]), "loans approved, " + line_ + " in every 100"], [pc(R[1]), "of them went bad. Approving everyone gives " + pc(A[1])], [pc(R[2]), "earned on the money lent, over the life of the loans. Approving everyone earns " + pc(A[2])]].map(([v, t]) => `<div><b>${v}</b><p>${t}</p></div>`).join("");
  const at = k => D.cut[k].rows[line_ - 30], top = WHO.map(([k, n]) => [at(k)[2], n]).sort((a, b) => b[0] - a[0]);
  $("#cutt").textContent = `Sorted this way, the return peaks at ${pc(C.rows[best][2])} when ${best + 30 === 30 ? "only 30 in 100 are approved, the tightest setting here" : best + 30 + " in 100 are approved"}. At ${line_} in 100, ${top[0][1].toLowerCase()} earn${/trees/.test(top[0][1]) ? "" : "s"} the most: ${pc(top[0][0], 2)}, against ${pc(top[1][0], 2)} and ${pc(top[2][0], 2)}.`.replace("lender's grade earn", "the lender's grade earn").replace("scorecard earn", "the scorecard earn");
  const c = $("#draw"); c.setAttribute("aria-valuenow", line_); c.setAttribute("aria-valuetext", line_ + " in 100 approved, " + pc(R[1]) + " of them went bad"); cancelAnimationFrame(craf); const from = shown || C.cards, t0 = performance.now(); const go = t => { const u = still ? 1 : clamp((t - t0) / 260, 0, 1); shown = C.cards.map((v, i) => from[i] + (v - from[i]) * u); drawers(shown); if (u < 1) craf = requestAnimationFrame(go); }; go(t0);
}
function drawers(v) {
  const [g, w, h] = pen($("#draw")), L = 44, Rr = 6, u = (w - L - Rr) / 100, b0 = h - 34, H = b0 - 46, Y = x => b0 - x / .45 * H; g.font = "400 14px AN"; g.textAlign = "right";
  for (const t of [.1, .2, .3, .4]) { g.fillStyle = "rgba(29,27,25,.28)"; g.fillRect(L, Y(t), w - L - Rr, 1); g.fillStyle = INK; g.fillText(t * 100 + "%", L - 7, Y(t) + 5); }
  for (let i = 0; i < 100; i++) { const out = i >= line_, x = L + i * u, d = out ? 12 : 0; g.globalAlpha = out ? .42 : 1; g.fillStyle = "#fdf6de"; g.fillRect(x + .5, 40 + d, u - 1, H + 6); g.strokeStyle = "#9b6f68"; g.lineWidth = .7; g.strokeRect(x + .5, 40 + d, u - 1, H + 6); g.fillStyle = RED; const y = Y(Math.min(.45, v[i])); g.fillRect(x + 1, y + d, u - 2, b0 - y); }
  g.globalAlpha = 1; g.fillStyle = "#f2b9b2"; g.fillRect(L, b0, w - L, 34); g.fillStyle = INK; g.fillRect(L, b0, w - L - Rr, 2); g.textAlign = "left"; g.fillText("safest", L, h - 9); g.textAlign = "right"; g.fillText("riskiest", w - Rr, h - 9);
  const x = L + line_ * u; const m = g.createLinearGradient(x - 6, 0, x + 6, 0); m.addColorStop(0, "#5d6368"); m.addColorStop(.5, "#eef0f1"); m.addColorStop(1, "#5d6368"); g.fillStyle = m; g.fillRect(x - 5, 22, 10, b0 - 14); g.fillStyle = INK; g.fillRect(x - (x > w - 70 ? 104 : 52), 0, 104, 27); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "700 16px AN"; g.fillText("approve " + line_, x - (x > w - 70 ? 52 : 0), 19);
}
const C1 = $("#draw"), mv = e => { const b = C1.getBoundingClientRect(); line_ = clamp(Math.round((e.clientX - b.left - 44) / (b.width - 50) * 100), 30, 100); cutoff(); }; C1.onpointerdown = e => { C1.setPointerCapture(e.pointerId); mv(e); C1.onpointermove = mv; C1.onpointerup = C1.onpointercancel = () => { C1.onpointermove = null; }; };
C1.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (d) { e.preventDefault(); line_ = clamp(line_ + d, 30, 100); cutoff(); } };

/* ---------- mix or rate ---------- */
const M = D.mix, st = { w: 0, r: 0 }; let cur = null, mraf = 0; const val = (w, r) => M.reduce((s, m) => s + m[w ? 3 : 1] * m[r ? 4 : 2], 0);
for (const [id, k] of [["#mxw", "w"], ["#mxr", "r"]]) { $(id).innerHTML = ["as in 2013", "as in 2015"].map((n, j) => `<button aria-pressed="${j === 0}">${n}</button>`).join(""); $$(id + " button").forEach((b, j) => b.onclick = () => { st[k] = j; $$(id + " button").forEach((x, i) => x.setAttribute("aria-pressed", i === j)); mix(); }); }
function mix() {
  const v = val(st.w, st.r); $("#mxv").textContent = pc(v); $("#mxt").textContent = [["This is 2013 as it happened.", `Same grades as 2013, with 2015's bad rates. That alone lifts the total to ${pc(v)}: borrowers did worse inside every grade.`], [`The lender's mix got safer, with more A and B loans. On its own that would have cut the total to ${pc(v)}.`, "This is 2015 as it happened. The mix got safer on paper and every grade, from A to G, went bad more often than in 2013."]][st.w][st.r];
  const to = M.map(m => [m[st.w ? 3 : 1], m[st.r ? 4 : 2]]), from = cur || to, t0 = performance.now(); cancelAnimationFrame(mraf); const go = t => { const u = still ? 1 : clamp((t - t0) / 420, 0, 1), e = 1 - (1 - u) ** 3; cur = to.map((q, i) => [from[i][0] + (q[0] - from[i][0]) * e, from[i][1] + (q[1] - from[i][1]) * e]); mixd(); if (u < 1) mraf = requestAnimationFrame(go); }; go(t0);
}
function mixd() {
  const [g, w, h] = pen($("#mix")), L = 46, b0 = h - 36, H = b0 - 26, Y = v => b0 - v / .5 * H, W = w - L - 6; g.font = "400 14px AN"; g.textAlign = "right"; for (const t of [.1, .2, .3, .4]) { g.fillStyle = "rgba(29,27,25,.3)"; g.fillRect(L, Y(t), W, 1); g.fillStyle = INK; g.fillText(t * 100 + "%", L - 8, Y(t) + 5); }
  let x = L; cur.forEach(([a, r], i) => { const bw = Math.max(3, a * W); g.fillStyle = "#fdf3d8"; g.fillRect(x, Y(r), bw, b0 - Y(r)); g.save(); g.beginPath(); g.rect(x, Y(r), bw, b0 - Y(r)); g.clip(); g.strokeStyle = RED; g.lineWidth = 2.2; for (let k = x - h; k < x + bw + h; k += 8) { g.beginPath(); g.moveTo(k, b0); g.lineTo(k + h, b0 - h); g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, Y(r), bw, b0 - Y(r)); if (st.r) { g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x, Y(M[i][2])); g.lineTo(x + bw, Y(M[i][2])); g.stroke(); g.setLineDash([]); } g.textAlign = "center"; g.fillStyle = INK; if (bw > 14) { g.font = "700 18px AN"; g.fillText(M[i][0], x + bw / 2, b0 + 20); if (bw > 34) { g.font = "700 15px AN"; g.fillText(pc(r, 0), x + bw / 2, Y(r) - 7); } } x += bw; });
  g.font = "400 14px AN"; g.textAlign = "right"; g.fillText("width: share of loans", w - 6, h - 1);
}

/* ---------- vintages ---------- */
const QN = Object.keys(D.vint).sort(), lab = q => q.slice(0, 4) + " Q" + q.slice(5); let vm = 3, vq = "2015Q2"; $("#vq").innerHTML = QN.map(q => `<option value="${q}"${q === vq ? " selected" : ""}>${lab(q)}</option>`).join("");
$("#vm").oninput = e => { vm = +e.target.value; vin(); }; $("#vq").onchange = e => { vq = e.target.value; vin(); };
const corr = m => { const x = QN.map(q => D.vint[q][1][m - 1]), y = QN.map(q => D.vint[q][1][35]), a = v => v.reduce((s, z) => s + z, 0) / v.length, mx = a(x), my = a(y); let u = 0, p = 0, q = 0; x.forEach((v, i) => { u += (v - mx) * (y[i] - my); p += (v - mx) ** 2; q += (y[i] - my) ** 2; }); return u / Math.sqrt(p * q); };
function vin() {
  const [g, w, h] = pen($("#vc")), L = 44, Rr = 14, b0 = h - 34, X = m => L + m / 36 * (w - L - Rr), Y = v => b0 - v / .165 * (b0 - 22); g.font = "400 14px AN"; g.fillStyle = INK; g.textAlign = "right"; for (const t of [.05, .1, .15]) { g.fillText(t * 100 + "%", L - 7, Y(t) + 5); g.fillStyle = "rgba(29,27,25,.22)"; g.fillRect(L, Y(t), w - L - Rr, 1); g.fillStyle = INK; } g.textAlign = "center"; for (const m of [6, 12, 18, 24, 30, 36]) g.fillText(m, X(m), h - 12); g.fillRect(L, b0, w - L - Rr, 1.5);
  const one = q => { g.beginPath(); g.moveTo(X(0), Y(0)); D.vint[q][1].forEach((v, k) => g.lineTo(X(k + 1), Y(v))); g.stroke(); }; g.strokeStyle = "rgba(60,60,60,.42)"; g.lineWidth = 1.5; QN.forEach(q => { if (q !== vq) one(q); }); g.strokeStyle = BLUE; g.lineWidth = 3.4; one(vq);
  const x = X(vm); g.fillStyle = "rgba(179,32,28,.13)"; g.fillRect(x - 9, 12, 18, b0 - 12); g.fillStyle = RED; g.fillRect(x - 1, 12, 2, b0 - 12); const V = D.vint[vq][1]; g.beginPath(); g.arc(x, Y(V[vm - 1]), 6, 0, 7); g.fill(); g.font = "700 16px AN"; g.textAlign = x > w * .72 ? "right" : "left"; g.fillText(pc(V[vm - 1]) + " bad", x + (x > w * .72 ? -13 : 13), 28); g.fillStyle = BLUE; g.textAlign = "right"; g.fillText(lab(vq), w - Rr, Y(V[35]) - 9);
  const r = corr(vm), s = QN.reduce((a, q) => a + D.vint[q][1][vm - 1] / D.vint[q][1][35], 0) / QN.length; $("#vml").textContent = vm + (vm === 1 ? " month" : " months");
  $("#vt").textContent = `After ${vm} month${vm === 1 ? "" : "s"}, ${pc(s, 0)} of the loans that will go bad have done so. Across the 16 quarters, the rate at this point has a correlation of ${r.toFixed(2).replace("-", "\u2212")} with the final one. ` + (r < .3 ? "It says nothing about which quarter ends up worst." : r < .75 ? "A hint, no more." : r < .93 ? "Good enough to act on." : "The ranking is settled.");
}

/* ---------- verdict ---------- */
function gini() {
  const [g, w, h] = pen($("#gi")), sm = w < 440, L = sm ? 104 : 214, lo = .28, hi = .39, X = v => L + (v - lo) / (hi - lo) * (w - L - 16), u = (h - 40) / 4; g.font = "400 14px AN"; g.textAlign = "center"; g.fillStyle = INK; for (const t of [.3, .32, .34, .36, .38]) { g.fillText(t.toFixed(2), X(t), h - 8); g.fillStyle = "rgba(29,27,25,.2)"; g.fillRect(X(t), 6, 1, h - 34); g.fillStyle = INK; }
  D.gini.forEach(([n, v, a, b], i) => { const y = u * (i + .5) + 4, c = i === 3 ? RED : INK; g.strokeStyle = g.fillStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(X(a), y); g.lineTo(X(b), y); g.moveTo(X(a), y - 8); g.lineTo(X(a), y + 8); g.moveTo(X(b), y - 8); g.lineTo(X(b), y + 8); g.stroke(); g.beginPath(); g.arc(X(v), y, 7, 0, 7); g.fill(); g.textAlign = "left"; g.font = "700 16px AN"; const t = sm ? ["Lender's grade", "Scorecard", "Boosted trees", "Grade + score"][i] : n; g.fillText(t, 0, y + 1); g.font = "400 16px AN"; g.fillText(v.toFixed(3), 0, y + 19); });
}

const paint = () => { histo(QS.reduce((s, q) => s + q[5][pick[q[0]]][1], 0)); cutoff(); mixd(); vin(); gini(); rest(); };
deal(true); marks(); score(); mix(); paint(); document.fonts.ready.then(() => { paint(); $("#tool").classList.remove("fast"); });
let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(paint, 80); });
const tabs = $$(".tabs a"); new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tabs.forEach(t => t.classList.toggle("on", t.getAttribute("href") === "#" + e.target.id)); }), { rootMargin: "-45% 0px -50% 0px" }).observe($("#desk"));
{ const e = D.points.fico[0][1], t = QS.reduce((s, q) => s + q[5][0][1], 0); if (Math.abs(val(1, 1) - D.year["2015"]) > 1e-9 || Math.abs(val(0, 0) - D.year["2013"]) > 1e-9) console.error("mix does not add up"); if (!(e > 40 && t > 0)) console.error("points missing"); }
