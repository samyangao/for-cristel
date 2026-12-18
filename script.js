const CONFIG = {
  name: "Cristel Lee",
  from: "Sam",
  formspreeId: "",
  music: "audio/ilysb-stripped.mp3"
};

const PLANS = [
  {l:"Coffee",i:"☕",p:"coffee",n:"a slow morning",img:"images/date-coffee.jpg",g:["#F3D2A7","#A6603B"]},
  {l:"A movie",i:"🎬",p:"a movie",n:"shared popcorn",img:"images/date-movie.jpg",g:["#F0A0A8","#6D1B2A"]},
  {l:"Dinner",i:"🍽️",p:"dinner",n:"somewhere cozy",img:"images/date-dinner.jpg",g:["#F3C08D","#8E3E2C"]},
  {l:"Surprise me",i:"🎁",p:"a surprise",n:"trust me",img:"images/date-surprise.png",g:["#E8C7E8","#7A3E6E"]}
];

const DODGE_LINES = ["Nice try. It dodged you.","Too slow.","Are you sure?","Think about it...","It really doesn't want to be clicked.","Okay, last chance.","Fine, the No button gives up."];
const EASE = "cubic-bezier(.22,1,.36,1)";

const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const todayStr = new Date(Date.now() - new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);

const store = {
  get(k){try{return localStorage.getItem(k)}catch(e){return null}},
  set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
  clear(){try{localStorage.removeItem("cl_date")}catch(e){}}
};
if (location.search.includes("reset")) store.clear();

function readPrior(){
  try {
    const saved = JSON.parse(store.get("cl_date")||"null");
    return saved && saved.v === 2 ? saved : null;
  }
  catch(e){ return null; }
}

const prior = readPrior();
const FLOWER_TARGET = 10;
let chosen = prior && prior.d ? {d:prior.d, t:prior.t, plan:{l:prior.p, p:prior.ph}} : null;
let plan = null;
let entered = false;
let planSealed = Boolean(prior && prior.d && !prior.done);
let finalUnlocked = Boolean(prior && prior.done);
let flowerTaps = 0;
let unlockScheduled = false;
let unlockTimer = null;
let sealedPlan = prior && prior.d ? {d:prior.d, t:prior.t, ph:prior.ph} : null;
let finalNoteOpened = false;

/* ---------- Helpers ---------- */
function fmtDay(d){
  return new Date(d+"T00:00:00").toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"});
}
function fmtTime(t){
  const [h,m] = t.split(":").map(Number);
  return ((h%12)||12)+":"+String(m).padStart(2,"0")+" "+(h<12?"AM":"PM");
}
function setErr(el, message){
  el.textContent = message;
  if (reduce || !el.animate) return;
  el.animate(
    [
      {transform:"translateX(0)"},
      {transform:"translateX(-4px)"},
      {transform:"translateX(4px)"},
      {transform:"translateX(-2px)"},
      {transform:"translateX(0)"}
    ],
    {duration:320,easing:"ease-out"}
  );
}
function scrollToSection(id){
  const el = $(id);
  if (!el) return;
  el.classList.add("visible");
  el.scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"start"});
}

/* ---------- Petals ---------- */
function spawnPetals(container, count){
  if (!container || reduce) return;
  const colors = [
    ["#ffffff","#f8d7d3"],
    ["#fff4ef","#f2c2bf"],
    ["#fffdf8","#ffe3dc"],
    ["#fff0ec","#eeb0b2"]
  ];
  for (let i=0;i<count;i++){
    const p = document.createElement("span");
    const c = colors[i % colors.length];
    p.className = "petal";
    p.setAttribute("aria-hidden","true");
    p.style.left = Math.random()*100+"%";
    p.style.setProperty("--size",(11+Math.random()*16)+"px");
    p.style.setProperty("--dx",(Math.random()*180-90)+"px");
    p.style.setProperty("--dur",(9+Math.random()*10)+"s");
    p.style.setProperty("--delay",(-Math.random()*18)+"s");
    p.style.setProperty("--op",(0.65+Math.random()*0.28).toFixed(2));
    p.style.setProperty("--c1",c[0]);
    p.style.setProperty("--c2",c[1]);
    container.appendChild(p);
  }
}
spawnPetals($("introPetals"), 18);
spawnPetals($("heroPetals"), 22);

/* ---------- Hero heart + petal trail ---------- */
const TRAIL_GAP = 48;
const TRAIL_MAX = 40;
const TRAIL_HEART_COLORS = ["#E01E38","#F3B6B4","#F2A6A4","#FFF8EC"];
const TRAIL_PETAL_COLORS = [["#E01E38","#F2A6A4"],["#F3B6B4","#FFF8EC"],["#F2A6A4","#F3B6B4"],["#FFF8EC","#F2A6A4"]];
const hero = $("hero");
const heroTrail = $("heroTrail");
let trailLast = 0;

function spawnTrail(x, y){
  if (!heroTrail || heroTrail.childElementCount >= TRAIL_MAX) return;
  const isHeart = Math.random() < .5;
  const el = document.createElement("span");
  el.className = "hero-trace " + (isHeart ? "heart" : "petal");
  el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--x", x.toFixed(1) + "px");
  el.style.setProperty("--y", y.toFixed(1) + "px");
  el.style.setProperty("--size", (isHeart ? 11 + Math.random() * 7 : 7 + Math.random() * 5).toFixed(1) + "px");
  el.style.setProperty("--dx", (Math.random() * 36 - 18).toFixed(1) + "px");
  el.style.setProperty("--dy", (-(26 + Math.random() * 34)).toFixed(1) + "px");
  el.style.setProperty("--rot", (Math.random() * 150 - 75).toFixed(0) + "deg");
  el.style.setProperty("--dur", (0.85 + Math.random() * .25).toFixed(2) + "s");
  if (isHeart){
    el.textContent = Math.random() < .5 ? "♥" : "♡";
    el.style.setProperty("--c", TRAIL_HEART_COLORS[Math.floor(Math.random() * TRAIL_HEART_COLORS.length)]);
  } else {
    const pair = TRAIL_PETAL_COLORS[Math.floor(Math.random() * TRAIL_PETAL_COLORS.length)];
    el.style.setProperty("--c1", pair[0]);
    el.style.setProperty("--c2", pair[1]);
  }
  heroTrail.appendChild(el);
  el.addEventListener("animationend", () => el.remove(), {once: true});
}

if (!reduce && hero && heroTrail){
  hero.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" && !e.isPrimary) return;
    const now = performance.now();
    if (now - trailLast < TRAIL_GAP) return;
    trailLast = now;
    const rect = hero.getBoundingClientRect();
    spawnTrail(e.clientX - rect.left, e.clientY - rect.top);
  }, {passive: true});
}

/* ---------- Intro ---------- */
function enterSite(){
  if (entered) return;
  entered = true;
  primeAudio();
  startMusic();
  $("site").removeAttribute("inert");
  document.body.classList.remove("locked");
  $("intro").classList.add("gone");
  $("intro").setAttribute("aria-hidden","true");
  setTimeout(()=>{ $("intro").hidden = true; }, reduce ? 0 : 900);
  if (prior && prior.d){
    setTimeout(()=>{
      if (prior.done){
        enterFinal(prior.d, prior.t, prior.ph, false);
        scrollToSection("confirmedSection");
      } else {
        planSealed = true;
        sealedPlan = {d:prior.d, t:prior.t, ph:prior.ph};
        updateBouquetHint();
        scrollToSection("bouquet");
      }
    }, reduce ? 0 : 850);
  }
}
$("enterBtn").addEventListener("click", enterSite);

/* ---------- Plan cards ---------- */
function updateSummary(){
  const d = $("d").value;
  const t = $("t").value;
  const bits = [];
  if (plan) bits.push(plan.i+" "+plan.l);
  if (d) bits.push(fmtDay(d));
  if (t) bits.push(fmtTime(t));
  $("planSummary").textContent = bits.length ? bits.join(" · ") : "nothing picked yet — no pressure.";
}

function buildPlans(){
  const grid = $("plans");
  PLANS.forEach((p,i)=>{
    const card = document.createElement("button");
    card.type = "button";
    card.className = "plan-card";
    card.setAttribute("aria-pressed","false");
    card.style.setProperty("--i",i);

    const cover = document.createElement("span");
    cover.className = "plan-cover";
    cover.style.setProperty("--g1",p.g[0]);
    cover.style.setProperty("--g2",p.g[1]);

    const photo = document.createElement("img");
    photo.className = "plan-photo";
    photo.src = p.img;
    photo.alt = "";
    photo.loading = "eager";
    photo.decoding = "async";
    photo.draggable = false;
    photo.addEventListener("error",()=>photo.remove(),{once:true});

    const check = document.createElement("span");
    check.className = "plan-check";
    check.textContent = "✓";
    check.setAttribute("aria-hidden","true");

    cover.append(photo, check);

    const title = document.createElement("span");
    title.className = "plan-title";
    title.textContent = p.l;

    const note = document.createElement("span");
    note.className = "plan-note";
    note.textContent = p.n;

    card.append(cover, title, note);
    card.addEventListener("click",()=>{
      plan = p;
      document.querySelectorAll(".plan-card").forEach(c=>c.setAttribute("aria-pressed",String(c===card)));
      $("err").textContent = "";
      if (!reduce && card.animate){
        card.animate(
          [{transform:"scale(1)"},{transform:"scale(1.06)"},{transform:"scale(1)"}],
          {duration:320,easing:EASE}
        );
      }
      updateSummary();
    });
    grid.appendChild(card);
  });
}

buildPlans();

$("d").min = todayStr;
if (prior && prior.d){
  if (prior.d >= todayStr){
    $("d").value = prior.d;
    $("t").value = prior.t;
  }
  const match = PLANS.find(p=>p.l===prior.p);
  if (match){
    plan = match;
    const idx = PLANS.indexOf(match);
    const card = $("plans").children[idx];
    if (card) card.setAttribute("aria-pressed","true");
  }
}
updateSummary();
["input","change"].forEach(ev=>{
  $("d").addEventListener(ev,updateSummary);
  $("t").addEventListener(ev,updateSummary);
});

/* ---------- The dodging No ---------- */
let dodges = 0;
const no = document.createElement("button");
no.id = "no";
no.type = "button";
no.textContent = "No";
$("heroAsk").appendChild(no);

function overlaps(a,b){return !(a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom)}
function dodge(e){
  if (e) e.preventDefault();
  dodges++;
  updateHeartBeat();
  const stage = $("heroAsk").getBoundingClientRect();
  const yes = $("yes").getBoundingClientRect();
  const w = no.offsetWidth, h = no.offsetHeight;
  let x, y, tries = 0;
  do {
    x = 6 + Math.random()*(stage.width - w - 12);
    y = 6 + Math.random()*(stage.height - h - 12);
    tries++;
  } while (tries < 20 && overlaps({left:stage.left+x-10,right:stage.left+x+w+10,top:stage.top+y-10,bottom:stage.top+y+h+10}, yes));
  no.style.right = "auto";
  no.style.bottom = "auto";
  no.style.left = x+"px";
  no.style.top = y+"px";
  no.style.transform = "rotate("+(Math.random()*18-9)+"deg)";
  $("dodges").textContent = dodges+(dodges===1?" dodge":" dodges");
  $("dodges").classList.add("on");
  $("hint").textContent = DODGE_LINES[Math.min(dodges-1,DODGE_LINES.length-1)];
  $("yes").style.transform = "scale("+Math.min(1+dodges*.07,1.45)+")";
  if (dodges >= 7) no.style.display = "none";
}
["pointerenter","touchstart","click","focus"].forEach(ev=>no.addEventListener(ev,dodge,{passive:false}));

$("yes").addEventListener("click",()=>{
  no.style.display = "none";
  $("hint").textContent = "Yes! Best answer.";
  calmHeart();
  confetti();
  scrollToSection("planSection");
});

/* ---------- Seal the plan ---------- */
$("pick").addEventListener("click",()=>{
  const d = $("d").value;
  const t = $("t").value;
  if (!d) return setErr($("err"),"Pick a day first.");
  if (!t) return setErr($("err"),"Pick a time too.");
  if (!plan) return setErr($("err"),"Choose a plan.");

  chosen = {d, t, plan};
  resetFinalUI();
  resetBouquetBlooms();
  planSealed = true;
  finalUnlocked = false;
  flowerTaps = 0;
  unlockScheduled = false;
  clearTimeout(unlockTimer);
  unlockTimer = null;
  sealedPlan = {d, t, ph:plan.p};
  store.set("cl_date", JSON.stringify({d, t, p:plan.l, ph:plan.p, at:todayStr, v:2, done:0}));
  updateSummary();
  updateBouquetHint();
  playChime();
  notifyPlan(d, t, plan);
  scrollToSection("bouquet");
});

function notifyPlan(d, t, p){
  if (!CONFIG.formspreeId) return;
  fetch("https://formspree.io/f/"+CONFIG.formspreeId,{
    method:"POST",
    headers:{"Content-Type":"application/json","Accept":"application/json"},
    body:JSON.stringify({
      subject:CONFIG.name+" said YES",
      day:fmtDay(d), time:fmtTime(t), plan:p.l,
      message:CONFIG.name+" said yes to "+p.p+" on "+fmtDay(d)+" at "+fmtTime(t)+"."
    })
  }).catch(()=>{});
}

/* ---------- Short note typewriter ---------- */
const noteTextEl = document.querySelector(".short-note-text");
const noteReveal = $("shortNoteReveal");
const noteSignature = noteReveal ? noteReveal.querySelector(".signature") : null;
const NOTE_TYPE_MS = 18;
const NOTE_LINE_PAUSE = 200;
const NOTE_PARA_PAUSE = 420;
let noteLines = [];
let noteFullText = "";
let noteTyper = null;
let noteTypeTimer = null;
let noteTyping = false;

function setNoteSignature(show){
  if (noteSignature) noteSignature.hidden = !show;
}

function initTypewriter(){
  if (!noteTextEl) return;
  const raw = noteTextEl.textContent.replace(/\r\n?/g, "\n");
  noteLines = raw.split("\n").map(line => line.trim());
  while (noteLines.length && !noteLines[0]) noteLines.shift();
  while (noteLines.length && !noteLines[noteLines.length - 1]) noteLines.pop();
  noteFullText = noteLines.join("\n");
  noteTextEl.setAttribute("aria-label", noteFullText);
  noteTextEl.textContent = "";
  noteTyper = document.createElement("span");
  noteTyper.className = "short-note-typer";
  noteTyper.setAttribute("aria-hidden", "true");
  noteTextEl.appendChild(noteTyper);
  setNoteSignature(false);
}

function stopTyping(){
  if (noteTypeTimer){ clearTimeout(noteTypeTimer); noteTypeTimer = null; }
  noteTyping = false;
}

function finishTypewriter(){
  stopTyping();
  if (!noteTextEl || !noteTyper) return;
  noteTyper.textContent = noteFullText;
  noteTextEl.classList.remove("typing");
  noteTextEl.classList.add("done");
  setNoteSignature(true);
}

function typeNext(line, pos, out){
  if (!noteTyping || !noteTyper) return;
  if (line >= noteLines.length){ finishTypewriter(); return; }
  const text = noteLines[line];
  if (pos < text.length){
    const next = out + text[pos];
    noteTyper.textContent = next;
    noteTypeTimer = setTimeout(() => typeNext(line, pos + 1, next), NOTE_TYPE_MS);
    return;
  }
  if (line === noteLines.length - 1){ finishTypewriter(); return; }
  const next = out + "\n";
  noteTyper.textContent = next;
  const pause = text.length === 0 ? NOTE_PARA_PAUSE : NOTE_LINE_PAUSE;
  noteTypeTimer = setTimeout(() => typeNext(line + 1, 0, next), pause);
}

function startTypewriter(){
  if (!noteTextEl || !noteTyper) return;
  stopTyping();
  if (reduce){
    finishTypewriter();
    return;
  }
  noteTyper.textContent = "";
  noteTextEl.classList.remove("done");
  noteTextEl.classList.add("typing");
  setNoteSignature(false);
  noteTyping = true;
  typeNext(0, 0, "");
}

function skipTypewriter(){
  if (noteTyping) finishTypewriter();
}

function resetTypewriter(){
  stopTyping();
  if (noteTextEl) noteTextEl.classList.remove("typing","done");
  if (noteTyper) noteTyper.textContent = "";
  setNoteSignature(false);
}

initTypewriter();
if (noteReveal && noteTextEl){
  noteReveal.addEventListener("click", skipTypewriter);
  noteReveal.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && noteTyping){
      e.preventDefault();
      skipTypewriter();
    }
  });
}

/* ---------- Final confirmation ---------- */
function enterFinal(d, t, ph, celebrate){
  $("when").textContent = fmtDay(d)+" at "+fmtTime(t)+", for "+ph+".";
  $("fromSignature").textContent = CONFIG.from;
  if (CONFIG.music) $("music").style.display = "block";

  const section = $("confirmedSection");
  section.hidden = false;
  section.classList.add("visible");

  if (celebrate) confetti();
}

function resetFinalUI(){
  finalNoteOpened = false;
  resetTypewriter();
  const section = $("confirmedSection");
  if (section){
    section.hidden = true;
    section.classList.remove("visible");
  }
  const wrap = $("finalEnvelopeWrap");
  if (wrap) wrap.hidden = false;
  const env = $("finalEnvelopeBtn");
  if (env){
    env.hidden = false;
    env.classList.remove("open");
    env.setAttribute("aria-expanded","false");
  }
  const reveal = $("shortNoteReveal");
  if (reveal){
    reveal.hidden = true;
    reveal.classList.remove("show");
  }
}

function openFinalNote(){
  if (finalNoteOpened) return;
  finalNoteOpened = true;
  const env = $("finalEnvelopeBtn");
  if (env){
    env.classList.add("open");
    env.setAttribute("aria-expanded","true");
  }
  setTimeout(()=>{
    const wrap = $("finalEnvelopeWrap");
    if (wrap) wrap.hidden = true;
    const reveal = $("shortNoteReveal");
    if (reveal){
      reveal.hidden = false;
      reveal.classList.add("show");
      reveal.focus({preventScroll:true});
      startTypewriter();
    }
  }, reduce ? 0 : 650);
}
if ($("finalEnvelopeBtn")) $("finalEnvelopeBtn").addEventListener("click", openFinalNote);

/* ---------- Bouquet notes ---------- */
const bouquetStage = document.querySelector(".bouquet-stage");
const bouquetNote = $("bouquetNoteCard");
const bouquetNoteText = $("bouquetNoteText");
const bouquetBlooms = [...document.querySelectorAll(".bloom")];
const bouquetColors = [
  ["#ffffff","#f5c7c4"],
  ["#fff4ef","#f2c2bf"],
  ["#fffdf8","#ffe3dc"],
  ["#ffe0dd","#eeb0b2"]
];

function burstBouquetPetals(bloom){
  if (reduce || !bouquetStage || !bouquetNote) return;
  const stageRect = bouquetStage.getBoundingClientRect();
  const bloomRect = bloom.getBoundingClientRect();
  const x = bloomRect.left - stageRect.left + bloomRect.width / 2;
  const y = bloomRect.top - stageRect.top + bloomRect.height / 2;

  for (let i=0;i<10;i++){
    const petal = document.createElement("span");
    const color = bouquetColors[i % bouquetColors.length];
    petal.className = "bouquet-petal burst";
    petal.setAttribute("aria-hidden","true");
    petal.style.left = x+"px";
    petal.style.top = y+"px";
    petal.style.background = "linear-gradient(135deg,"+color[0]+","+color[1]+")";
    petal.style.setProperty("--dx",(Math.random()*150-75)+"px");
    petal.style.setProperty("--dy",(-40-Math.random()*90)+"px");
    petal.style.setProperty("--rot",(Math.random()*220-110)+"deg");
    petal.style.animationDuration = (0.8+Math.random()*0.7)+"s";
    bouquetStage.appendChild(petal);
    petal.addEventListener("animationend",()=>petal.remove(),{once:true});
  }
}

function updateBouquetProgress(){
  if (!bouquetStage) return;
  const p = Math.min(flowerTaps, FLOWER_TARGET) / FLOWER_TARGET;
  bouquetStage.style.setProperty("--p", p.toFixed(2));
  bouquetStage.style.setProperty("--glow", (p * 26).toFixed(1) + "px");
  bouquetStage.style.setProperty("--glow-a", (p * .72).toFixed(2));
  bouquetStage.style.setProperty("--aura-a", (.62 + p * .36).toFixed(2));
  bouquetStage.style.setProperty("--aura-b", (p * .5).toFixed(2));
  bouquetStage.classList.toggle("full", p >= 1);
}

function updateBouquetHint(){
  updateBouquetProgress();
  const mark = $("bouquetMark");
  if (mark) mark.hidden = !(planSealed && !finalUnlocked);
  const hint = $("bouquetHint");
  if (!hint) return;
  if (finalUnlocked){
    hint.textContent = "the short note is below";
  } else if (planSealed){
    hint.textContent = "tap the blooms — "+Math.min(flowerTaps, FLOWER_TARGET)+" / "+FLOWER_TARGET;
  } else {
    hint.textContent = "tap any bloom for another little note";
  }
}

function openBloom(bloom){
  if (reduce){
    bloom.classList.remove("opening","pulse");
    bloom.classList.add("open");
    return;
  }
  if (!bloom.classList.contains("open")){
    bloom.classList.add("open","opening");
    return;
  }
  bloom.classList.remove("opening","pulse");
  void bloom.getBoundingClientRect();
  bloom.classList.add("pulse");
}

function resetBouquetBlooms(){
  bouquetBlooms.forEach(bloom => bloom.classList.remove("open","opening","pulse"));
  if (bouquetStage) bouquetStage.classList.remove("full");
}

bouquetBlooms.forEach((bloom, i) => {
  bloom.style.setProperty("--sway-delay", (i * .27).toFixed(2) + "s");
  bloom.addEventListener("animationend", e => {
    if (e.target !== bloom) return;
    if (e.animationName === "bloomOpen") bloom.classList.remove("opening");
    else if (e.animationName === "bloomPulse") bloom.classList.remove("pulse");
  });
});
updateBouquetProgress();

function unlockFinal(){
  if (finalUnlocked || !sealedPlan) return;
  finalUnlocked = true;
  updateBouquetHint();
  try {
    const saved = JSON.parse(store.get("cl_date")||"{}");
    saved.done = 1;
    saved.v = 2;
    store.set("cl_date", JSON.stringify(saved));
  } catch(e){}
  startTulipEnhancement();
}

/* ---------- Tulip bouquet enhancement ---------- */
let tulipActive = false;
let tulipReadyTimer = null;
let tulipAutoTimer = null;
let tulipFsByButton = false;
let tulipWasFullscreen = false;

function tulipFsElement(){
  return document.fullscreenElement || document.webkitFullscreenElement || document.webkitCurrentFullScreenElement || null;
}

function updateTulipFullscreenBtn(){
  const btn = $("tulipFullscreen");
  if (!btn) return;
  const on = tulipFsElement() === $("tulipOverlay");
  btn.textContent = on ? "Exit fullscreen" : "Fullscreen";
  btn.setAttribute("aria-pressed", String(on));
}

function exitTulipFullscreen(){
  try {
    if (tulipFsElement() !== $("tulipOverlay")) return;
    const exit = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
    if (!exit) return;
    const result = exit.call(document);
    if (result && typeof result.catch === "function"){
      result.catch(()=>{ tulipFsByButton = false; });
    }
    if (result && typeof result.then === "function"){
      result.then(updateTulipFullscreenBtn, ()=>{});
    }
  } catch(e){
    tulipFsByButton = false;
  }
}

function toggleTulipFullscreen(){
  if (!tulipActive) return;
  const overlay = $("tulipOverlay");
  if (!overlay) return;
  if (tulipFsElement() === overlay){
    tulipFsByButton = true;
    exitTulipFullscreen();
    return;
  }
  try {
    const request = overlay.requestFullscreen || overlay.webkitRequestFullscreen || overlay.webkitRequestFullScreen;
    if (!request) return;
    const result = request.call(overlay);
    if (result && typeof result.catch === "function") result.catch(()=>{});
    if (result && typeof result.then === "function"){
      result.then(updateTulipFullscreenBtn, ()=>{});
    }
  } catch(e){}
}

function onTulipFullscreenChange(){
  try {
    const fs = tulipFsElement();
    const onOverlay = fs === $("tulipOverlay");
    if (!fs && tulipActive && tulipWasFullscreen && !tulipFsByButton){
      closeTulipEnhancement();
    }
    tulipFsByButton = false;
    tulipWasFullscreen = onOverlay;
    updateTulipFullscreenBtn();
  } catch(e){}
}

const fsOverlay = $("tulipOverlay");
const fsButton = $("tulipFullscreen");
if (fsButton && fsOverlay && !(fsOverlay.requestFullscreen || fsOverlay.webkitRequestFullscreen || fsOverlay.webkitRequestFullScreen)){
  fsButton.hidden = true;
}
["fullscreenchange","webkitfullscreenchange"].forEach(ev=>document.addEventListener(ev, onTulipFullscreenChange));
if (fsButton) fsButton.addEventListener("click", toggleTulipFullscreen);

function startTulipEnhancement(){
  if (tulipActive) return;
  tulipActive = true;
  const overlay = $("tulipOverlay");
  const video = $("tulipVideo");
  const button = $("tulipContinue");
  const site = $("site");
  if (!overlay){
    finishEnhancement();
    return;
  }
  if (site) site.setAttribute("inert","");
  document.body.classList.add("locked");
  overlay.classList.remove("ready","leaving");
  overlay.hidden = false;
  tulipFsByButton = false;
  tulipWasFullscreen = tulipFsElement() === overlay;
  updateTulipFullscreenBtn();
  if (button){
    button.style.opacity = "0";
    button.style.visibility = "hidden";
    button.style.pointerEvents = "none";
    button.style.transform = "translateY(8px)";
  }
  if (video){
    try {
      video.pause();
      video.currentTime = 0;
      const playing = video.play();
      if (playing && typeof playing.catch === "function") playing.catch(()=>{});
    } catch(e){}
  }
  overlay.focus({preventScroll:true});
  tulipReadyTimer = setTimeout(()=>{
    overlay.classList.add("ready");
    if (button){
      button.style.opacity = "1";
      button.style.visibility = "visible";
      button.style.pointerEvents = "auto";
      button.style.transform = "none";
    }
  }, reduce ? 400 : 3800);
  tulipAutoTimer = setTimeout(closeTulipEnhancement, reduce ? 7000 : 14000);
}

function closeTulipEnhancement(){
  if (!tulipActive) return;
  tulipActive = false;
  clearTimeout(tulipReadyTimer);
  clearTimeout(tulipAutoTimer);
  tulipReadyTimer = null;
  tulipAutoTimer = null;
  const overlay = $("tulipOverlay");
  exitTulipFullscreen();
  overlay.classList.remove("ready");
  overlay.classList.add("leaving");
  const video = $("tulipVideo");
  if (video){
    try { video.pause(); } catch(e){}
  }
  setTimeout(()=>{
    overlay.hidden = true;
    overlay.classList.remove("leaving");
    finishEnhancement();
  }, reduce ? 0 : 550);
}

function finishEnhancement(){
  const site = $("site");
  if (site) site.removeAttribute("inert");
  document.body.classList.remove("locked");
  if (!sealedPlan) return;
  enterFinal(sealedPlan.d, sealedPlan.t, sealedPlan.ph, true);
  scrollToSection("confirmedSection");
}

if ($("tulipContinue")) $("tulipContinue").addEventListener("click", closeTulipEnhancement);
document.addEventListener("keydown",e=>{
  if (e.key === "Escape" && tulipActive) closeTulipEnhancement();
});

function showBouquetNote(bloom){
  const note = bloom.getAttribute("data-note");
  if (!note || !bouquetNote || !bouquetNoteText) return;
  playPop();
  openBloom(bloom);
  bouquetNoteText.textContent = note;
  bouquetNote.classList.add("has-note");
  bouquetNote.classList.remove("pop");
  void bouquetNote.offsetWidth;
  bouquetNote.classList.add("pop");
  burstBouquetPetals(bloom);

  if (planSealed && !finalUnlocked){
    flowerTaps++;
    updateBouquetHint();
    if (flowerTaps >= FLOWER_TARGET && !unlockScheduled){
      unlockScheduled = true;
      if (reduce){
        unlockFinal();
      } else {
        unlockTimer = setTimeout(() => {
          unlockTimer = null;
          unlockFinal();
        }, 380);
      }
    }
  }
}

bouquetBlooms.forEach(bloom=>{
  bloom.addEventListener("click",()=>showBouquetNote(bloom));
  bloom.addEventListener("keydown",e=>{
    if (e.key === "Enter" || e.key === " "){
      e.preventDefault();
      showBouquetNote(bloom);
    }
  });
});

/* ---------- Heartbeat ---------- */
const heartHero = document.querySelector(".heart-hero");

function updateHeartBeat(){
  if (!heartHero || reduce) return;
  const heat = Math.min(dodges / 7, 1);
  heartHero.style.setProperty("--beat", (1.6 - heat * 1.1).toFixed(2) + "s");
  heartHero.style.setProperty("--glow-r", (18 + heat * 22).toFixed(0) + "px");
  heartHero.style.setProperty("--glow-a", (.5 + heat * .35).toFixed(2));
}

function calmHeart(){
  if (!heartHero || reduce) return;
  heartHero.classList.add("calm");
  heartHero.style.setProperty("--beat", "2.8s");
  heartHero.style.setProperty("--glow-r", "42px");
  heartHero.style.setProperty("--glow-a", "0.85");
}
updateHeartBeat();

/* ---------- Sound effects ---------- */
const SFX_VOLUME = 0.18;
let sfx = null;
let soundOn = store.get("cl_sound") !== "off";

function getAudio(){
  try {
    if (sfx) return sfx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = SFX_VOLUME;
    master.connect(ctx.destination);
    sfx = {ctx, master};
    return sfx;
  } catch(e){
    sfx = null;
    return null;
  }
}

function primeAudio(){
  try {
    const a = getAudio();
    if (!a) return;
    if (a.ctx.state === "suspended"){
      const resuming = a.ctx.resume();
      if (resuming && typeof resuming.catch === "function") resuming.catch(()=>{});
    }
  } catch(e){}
}

function audioReady(){
  if (!soundOn) return null;
  const a = getAudio();
  if (!a) return null;
  try {
    if (a.ctx.state === "suspended"){
      const resuming = a.ctx.resume();
      if (resuming && typeof resuming.catch === "function") resuming.catch(()=>{});
    }
  } catch(e){}
  return a;
}

function makeTone(a, type, freq, start, peak, dur, dropTo){
  try {
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (dropTo) osc.frequency.exponentialRampToValueAtTime(dropTo, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(a.master);
    osc.start(start);
    osc.stop(start + dur + 0.03);
    osc.onended = () => {
      try { osc.disconnect(); gain.disconnect(); } catch(e){}
    };
  } catch(e){}
}

function playPop(){
  try {
    const a = audioReady();
    if (!a) return;
    const t = a.ctx.currentTime;
    const f = 340 + Math.random() * 160;
    makeTone(a, "sine", f * 1.45, t, 0.7, 0.14, f * 0.72);
    makeTone(a, "triangle", f * 2.05, t, 0.16, 0.1);
  } catch(e){}
}

function playChime(){
  try {
    const a = audioReady();
    if (!a) return;
    const t = a.ctx.currentTime + 0.02;
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24]].forEach(([freq, offset]) => {
      makeTone(a, "sine", freq, t + offset, 0.42, 1.25);
      makeTone(a, "triangle", freq * 2, t + offset, 0.07, 0.6);
    });
  } catch(e){}
}

const soundBtn = $("sound");
function updateSoundBtn(){
  if (!soundBtn) return;
  soundBtn.setAttribute("aria-pressed", String(soundOn));
  soundBtn.textContent = soundOn ? "Sound on" : "Sound off";
}
if (soundBtn){
  updateSoundBtn();
  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    store.set("cl_sound", soundOn ? "on" : "off");
    updateSoundBtn();
    if (soundOn){
      primeAudio();
      playPop();
    }
  });
}

/* ---------- Music ---------- */
const MUSIC_VOLUME = 0.4;
let audio = null;

function ensureMusic(){
  if (!CONFIG.music) return null;
  if (!audio){
    audio = new Audio(CONFIG.music);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = MUSIC_VOLUME;
    audio.addEventListener("play", ()=>setMusicButton(true));
    audio.addEventListener("pause", ()=>setMusicButton(false));
  }
  return audio;
}

function setMusicButton(on){
  const btn = $("music");
  if (!btn) return;
  btn.setAttribute("aria-pressed", String(on));
  btn.textContent = on ? "Pause music" : "Play music";
}

function startMusic(){
  const track = ensureMusic();
  if (!track) return;
  setMusicButton(true);
  try {
    const playing = track.play();
    if (playing && typeof playing.catch === "function"){
      playing.catch(()=>{ if (track.paused) setMusicButton(false); });
    }
  } catch(e){
    setMusicButton(false);
  }
}

$("music").addEventListener("click",()=>{
  const track = ensureMusic();
  if (!track) return;
  if (!track.paused){
    track.pause();
    return;
  }
  setMusicButton(true);
  try {
    const playing = track.play();
    if (playing && typeof playing.catch === "function"){
      playing.catch(()=>{ if (track.paused) setMusicButton(false); });
    }
  } catch(e){
    setMusicButton(false);
  }
});
if (CONFIG.music) $("music").style.display = "block";

/* ---------- Confetti ---------- */
function confetti(){
  if (reduce) return;
  const cols = ["#E01E38","#F3B6B4","#F2A6A4","#E8B567","#FFF8EC","#A30D23"];
  const glyphs = ["♥","✿","✦","❀","♡"];
  for (let i=0;i<90;i++){
    const c = document.createElement("i");
    const isGlyph = i % 6 === 0;
    c.className = "cf" + (isGlyph ? " cf-glyph" : (i % 3 === 0 ? " cf-round" : ""));
    if (isGlyph){
      c.textContent = glyphs[i % glyphs.length];
      c.style.color = cols[i % cols.length];
      c.style.fontSize = (14+Math.random()*12)+"px";
    } else {
      c.style.background = cols[i % cols.length];
    }
    c.style.left = Math.random()*100+"vw";
    c.style.setProperty("--dx",(Math.random()*180-90)+"px");
    c.style.setProperty("--r",(360+Math.random()*540)+"deg");
    c.style.animationDuration = (2.4+Math.random()*2.4)+"s";
    c.style.animationDelay = (Math.random()*.7)+"s";
    document.body.appendChild(c);
    c.addEventListener("animationend",()=>c.remove(),{once:true});
  }
}

/* ---------- Photo frames ---------- */
const PHOTO_DB = "cristel_photos";
const PHOTO_STORE = "photos";
const photoPicker = $("photoPicker");
const polaroids = [...document.querySelectorAll(".polaroid")];
let photoTarget = null;
let photoDb = null;

function openPhotoDb(){
  return new Promise(resolve => {
    try {
      if (!("indexedDB" in window)) return resolve(null);
      const req = indexedDB.open(PHOTO_DB, 1);
      req.onupgradeneeded = () => {
        try { req.result.createObjectStore(PHOTO_STORE, {keyPath:"slot"}); } catch(e){}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch(e){ resolve(null); }
  });
}

function photoDbRun(mode, run){
  return new Promise(resolve => {
    const exec = db => {
      if (!db) return resolve(null);
      try {
        const tx = db.transaction(PHOTO_STORE, mode);
        const req = run(tx.objectStore(PHOTO_STORE));
        tx.oncomplete = () => resolve(req ? req.result : true);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
        if (req) req.onerror = () => resolve(null);
      } catch(e){ resolve(null); }
    };
    if (photoDb) exec(photoDb);
    else openPhotoDb().then(db => { photoDb = db; exec(db); });
  });
}

function loadSavedPhotos(){
  return new Promise(resolve => {
    const items = [];
    const exec = db => {
      if (!db) return resolve(items);
      try {
        const tx = db.transaction(PHOTO_STORE, "readonly");
        const req = tx.objectStore(PHOTO_STORE).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return resolve(items);
          if (cursor.value && cursor.value.blob) items.push(cursor.value);
          cursor.continue();
        };
        req.onerror = () => resolve(items);
        tx.onerror = () => resolve(items);
      } catch(e){ resolve(items); }
    };
    if (photoDb) exec(photoDb);
    else openPhotoDb().then(db => { photoDb = db; exec(db); });
  });
}

function savePhoto(slot, blob){
  photoDbRun("readwrite", store => store.put({slot, blob}));
}

function removePhoto(slot){
  photoDbRun("readwrite", store => store.delete(slot));
}

function setPolaroidLabel(card){
  const cap = card.getAttribute("data-caption") || "photo";
  if (!card.classList.contains("has-photo")){
    card.setAttribute("aria-label", "Add a photo for " + cap);
  } else if (card.classList.contains("zoomed")){
    card.setAttribute("aria-label", "Shrink photo for " + cap);
  } else {
    card.setAttribute("aria-label", "Enlarge photo for " + cap);
  }
}

function clearPolaroidZoom(except){
  polaroids.forEach(card => {
    if (card === except || !card.classList.contains("zoomed")) return;
    card.classList.remove("zoomed");
    setPolaroidLabel(card);
  });
}

function pickPhoto(card){
  photoTarget = card;
  if (!photoPicker) return;
  try {
    photoPicker.value = "";
    photoPicker.click();
  } catch(e){}
}

function showPickedPhoto(card, file, persist){
  if (!card || !file || (file.type && !file.type.startsWith("image/"))) return;
  const img = card.querySelector(".polaroid-img");
  if (!img) return;
  let url = "";
  try { url = URL.createObjectURL(file); } catch(e){ return; }
  const old = img.getAttribute("data-url");
  if (old){ try { URL.revokeObjectURL(old); } catch(e){} }
  const slot = polaroids.indexOf(card);
  const shouldSave = persist !== false && slot >= 0;
  img.setAttribute("data-url", url);
  img.alt = "Photo for " + (card.getAttribute("data-caption") || "you");
  img.onload = () => {
    if (shouldSave) savePhoto(slot, file);
  };
  img.onerror = () => {
    try { URL.revokeObjectURL(url); } catch(e){}
    img.removeAttribute("src");
    img.removeAttribute("data-url");
    img.hidden = true;
    card.classList.remove("has-photo","zoomed");
    setPolaroidLabel(card);
    if (slot >= 0) removePhoto(slot);
  };
  img.src = url;
  card.classList.add("has-photo");
  img.hidden = false;
  setPolaroidLabel(card);
}

function restoreSavedPhotos(){
  loadSavedPhotos().then(items => {
    items.forEach(item => {
      const card = polaroids[item.slot];
      if (card && !card.classList.contains("has-photo")) showPickedPhoto(card, item.blob, false);
    });
  });
}

restoreSavedPhotos();

polaroids.forEach(card => {
  setPolaroidLabel(card);
  card.addEventListener("click", () => {
    if (!card.classList.contains("has-photo")){
      pickPhoto(card);
      return;
    }
    if (card.classList.contains("zoomed")){
      card.classList.remove("zoomed");
    } else {
      clearPolaroidZoom(card);
      card.classList.add("zoomed");
    }
    setPolaroidLabel(card);
  });
});

if (photoPicker){
  photoPicker.addEventListener("change", () => {
    const file = photoPicker.files && photoPicker.files[0];
    const card = photoTarget;
    photoTarget = null;
    if (!card || !file) return;
    clearPolaroidZoom(null);
    showPickedPhoto(card, file);
    photoPicker.value = "";
  });
  photoPicker.addEventListener("cancel", () => { photoTarget = null; });
}
document.addEventListener("keydown", e => {
  if (e.key === "Escape") clearPolaroidZoom(null);
});

/* ---------- Ripple ---------- */
if (!reduce){
  document.addEventListener("pointerdown",e=>{
    const target = e.target instanceof Element ? e.target.closest(".btn,.plan-card,.ghost") : null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.7;
    const dot = document.createElement("span");
    dot.className = "ripple";
    dot.setAttribute("aria-hidden","true");
    dot.style.width = dot.style.height = size+"px";
    dot.style.left = (e.clientX - rect.left - size/2)+"px";
    dot.style.top = (e.clientY - rect.top - size/2)+"px";
    target.appendChild(dot);
    dot.addEventListener("animationend",()=>dot.remove(),{once:true});
  });
}

/* ---------- Reveal on scroll ---------- */
const revealEls = [...document.querySelectorAll(".reveal")];
if (reduce || !("IntersectionObserver" in window)){
  revealEls.forEach(el=>el.classList.add("visible"));
} else {
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if (entry.isIntersecting){
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      }
    });
  },{threshold:.12, rootMargin:"0px 0px -8% 0px"});
  revealEls.forEach(el=>io.observe(el));
}
