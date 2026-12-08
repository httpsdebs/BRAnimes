const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const cards = [...document.querySelectorAll("[data-genre]")];
const shows = cards.map((card,i)=>({
  ...window.animeCatalog[i], card,title:card.dataset.title,
  src:card.querySelector("img").getAttribute("src")
}));
const byId = new Map(shows.map(show=>[show.id,show]));
const storageKey = "branimes:lista:v1";
let saved = new Set();
const episodes = new Map();
try {
  const entries = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(entries)) saved = new Set(entries.filter(id=>byId.has(id)));
  const markers = JSON.parse(localStorage.getItem(storageKey+":episodes") || "[]");
  if(Array.isArray(markers)) for(const item of markers) {
    if(!Array.isArray(item))continue;
    const [id,number]=item;
    if(byId.has(id)&&Number.isInteger(number)&&number>0)episodes.set(id+":"+number,{id,number});
  }
} catch { /* Keep an in-memory list when storage is unavailable. */ }
let focusedShow;
let currentScene = 1;
let lastTitle;
let bumper;
const drawer = document.querySelector("#minha-lista");
const episodeForm=document.querySelector("#episode-save");
const episodeNumber=document.querySelector("#episode-number");
const episodeSaved=document.querySelector("#episode-saved");
const episodeList=document.querySelector("#saved-episodes");
for(const trigger of document.querySelectorAll("[data-list]"))trigger.addEventListener("click",()=>{
  if(!drawer.open)drawer.showModal();
});
function persistEpisodes() {
  try { localStorage.setItem(storageKey+":episodes",JSON.stringify([...episodes.values()].map(({id,number})=>[id,number]))); } catch { /* Session storage is optional. */ }
}
episodeForm.addEventListener("submit",event=>{
  event.preventDefault();
  if(!focusedShow)return;
  const number=Number(episodeNumber.value);
  if(!Number.isInteger(number)||number<=0||(focusedShow.episodes&&number>focusedShow.episodes))return;
  episodes.set(focusedShow.id+":"+number,{id:focusedShow.id,number});
  episodeSaved.value="Episódio "+number+" guardado.";
  persistEpisodes();
  updateSaved();
});
const saveFeature = document.querySelector("#save-feature");
const savedList = document.querySelector("#saved-list");
const savedStatus = document.querySelector("#saved-status");
function writeMetadata(region,show) {
  region.replaceChildren();
  for (const [label,value] of [["Estreia",show.year],["Estúdio",show.studio],["Temporadas",show.seasons],["Arco de referência",show.arc]]) {
    const term=document.createElement("dt");
    const definition=document.createElement("dd");
    term.textContent=label;
    definition.textContent=value;
    region.append(term,definition);
  }
}
function setSaveLabel(button,show) {
  const exists=saved.has(show.id);
  button.setAttribute("aria-pressed",String(exists));
  button.setAttribute("aria-label",(exists?"Remover ":"Adicionar ")+show.title+(exists?" da Minha Lista":" à Minha Lista"));
  button.textContent=exists?"✓ Na Minha Lista":"+ Minha Lista";
}
function updateSaved() {
  const count = document.querySelector("#saved-count");
  count.textContent=saved.size+" / "+episodes.size;
  count.setAttribute("aria-label",saved.size+" títulos e "+episodes.size+" episódios");
  for(const show of shows) setSaveLabel(show.save,show);
  if(focusedShow)setSaveLabel(saveFeature,focusedShow);
  savedList.replaceChildren();
  for(const id of saved) {
    const show=byId.get(id);
    const row=document.createElement("li");
    const open=document.createElement("button");
    open.type="button";
    open.className="pick";
    open.textContent=show.title;
    open.addEventListener("click",()=>{ if(drawer.open)drawer.close(); openFeature(show); });
    const remove=document.createElement("button");
    remove.type="button";
    remove.className="save";
    remove.textContent="Remover";
    remove.setAttribute("aria-label","Remover "+show.title+" da Minha Lista");
    remove.addEventListener("click",()=>{
      toggleSaved(show);
      (savedList.querySelector("button") || document.querySelector("#saved-heading")).focus();
    });
    row.append(open,remove);
    savedList.append(row);
  }
  episodeList.replaceChildren();
  for(const [key,item] of episodes){
    const row=document.createElement("li");
    const name=byId.get(item.id).title;
    const label=document.createElement("span");
    label.textContent=name+" · Episódio "+item.number;
    const remove=document.createElement("button");
    remove.type="button";
    remove.className="save";
    remove.textContent="Remover";
    remove.setAttribute("aria-label","Remover episódio "+item.number+" de "+name);
    remove.addEventListener("click",()=>{
      episodes.delete(key);
      persistEpisodes();
      updateSaved();
      (episodeList.querySelector("button")||document.querySelector("#saved-heading")).focus();
    });
    row.append(label,remove);
    episodeList.append(row);
  }
  savedStatus.textContent=saved.size+" títulos e "+episodes.size+" episódios guardados.";
  if(!episodes.size){const empty=document.createElement("li");empty.textContent="Guarde um episódio numerado pela ficha do anime.";episodeList.append(empty);}
}
function toggleSaved(show) {
  if(!show)return;
  if(saved.has(show.id)) saved.delete(show.id); else saved.add(show.id);
  try { localStorage.setItem(storageKey,JSON.stringify([...saved])); } catch { /* The current session stays usable. */ }
  window.studio.play(saved.has(show.id)?4:0);
  updateSaved();
}
document.querySelector("#saved-heading").tabIndex=-1;
saveFeature.addEventListener("click",()=>toggleSaved(focusedShow));
function openFeature(show){
  showFeature(show,true);
  document.querySelector("#feature-title").focus({preventScroll:true});
  document.querySelector(".feature").scrollIntoView({behavior:motion.matches?"instant":"smooth",block:"center"});
}
const search = document.querySelector("#search");
const genre = document.querySelector("#genre");
const stage = document.querySelector(".stage");
const cylinder = document.querySelector(".cylinder");
const step = 360 / shows.length;
let slide = 0;
let drag;
let suppressClick = false;
let lastWheel = -Infinity;
let reveal;

for (const [index, show] of shows.entries()) {
  const poster = document.createElement("button");
  poster.type = "button";
  poster.className = "poster";
  poster.setAttribute("aria-label", show.title);
  poster.style.setProperty("--position", index * step + "deg");
  const image = new Image();
  image.src = show.src;
  image.alt = "";
  image.addEventListener("load", () => {
    poster.style.setProperty("--reflection", "url(" + JSON.stringify(image.currentSrc || image.src) + ")");
  });
  poster.append(image);
  poster.addEventListener("click", () => {
    if (suppressClick) return;
    const distance = (index - active() + shows.length) % shows.length;
    rotate(distance > shows.length / 2 ? distance - shows.length : distance, true);
  });
  cylinder.append(poster);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "pick";
  button.textContent = "Sinopse";
  button.setAttribute("aria-label", "Ver sinopse de " + show.title);
  button.addEventListener("click",()=>openFeature(show));
  const pad=show.card.querySelector(".pad");
  pad.querySelector(".meta").textContent=show.tags.join(" · ");
  const facts=document.createElement("dl");
  facts.className="catalog-info";
  writeMetadata(facts,show);
  const save=document.createElement("button");
  save.type="button";
  save.className="save";
  save.addEventListener("click",()=>toggleSaved(show));
  show.save=save;
  pad.append(facts,button,save);
}
document.querySelector("#feature-title").tabIndex = -1;

function active() {
  return (slide % shows.length + shows.length) % shows.length;
}
function rotate(delta, inspect = false) {
  slide += delta;
  cylinder.style.setProperty("--angle", -slide * step + "deg");
  document.querySelector("#current").value = shows[active()].title;
  [...cylinder.children].forEach((poster, i) => {
    poster.tabIndex = i === active() ? 0 : -1;
    poster.setAttribute("aria-current", String(i === active()));
  });
  if (inspect) showFeature(shows[active()], true);
}
function showFeature(show, animate) {
  const feature = document.querySelector(".feature");
  reveal?.cancel();
  feature.hidden = !show;
  if (!show) { focusedShow=undefined; return; }
  focusedShow=show;
  const changed=lastTitle!==show.id;
  lastTitle=show.id;
  episodeNumber.value="1";
  if(show.episodes)episodeNumber.max=show.episodes;else episodeNumber.removeAttribute("max");
  episodeSaved.value="";
  illuminate(show,animate&&changed);
  document.querySelector("#feature-title").textContent=show.title;
  document.querySelector("#feature-genre").textContent=show.tags.join(" · ");
  document.querySelector("#synopsis").textContent=show.synopsis;
  writeMetadata(document.querySelector("#feature-meta"),show);
  setSaveLabel(saveFeature,show);
  currentScene=1;
  updateProjection();
  if (animate && !motion.matches) {
    reveal = feature.animate([
      { clipPath:"polygon(0 0, 0 0, 18% 100%, 0 100%)" },
      { clipPath:"polygon(0 0, 100% 0, 100% 100%, 0 100%)" }
    ], { duration:520, easing:"cubic-bezier(.22,1,.36,1)" });
  }
}
function filter(animate = false) {
  const matches = shows.filter(show => {
    const visible = normalize(show.title).includes(normalize(search.value))
      && (!genre.value || show.tags.includes(genre.value));
    show.card.hidden = !visible;
    return visible;
  });
  document.querySelector("#count").textContent = matches.length ? matches.length + " no catálogo" : "Nenhum anime encontrado.";
  showFeature(matches[0], animate);
}
document.querySelectorAll("[data-step]").forEach(button => {
  button.addEventListener("click", () => rotate(Number(button.dataset.step), true));
});
document.querySelector("#open-current").addEventListener("click", () => showFeature(shows[active()], true));
document.querySelector(".screen").addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const onPoster = cylinder.contains(document.activeElement);
  rotate(event.key === "ArrowLeft" ? -1 : 1, true);
  if (onPoster) cylinder.children[active()].focus();
});
stage.addEventListener("wheel", event => {
  if (event.ctrlKey) return;
  event.preventDefault();
  if (performance.now() - lastWheel < 280) return;
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (!delta) return;
  lastWheel = performance.now();
  rotate(Math.sign(delta), true);
}, { passive:false });
stage.addEventListener("pointerdown", event => {
  if (drag || !event.isPrimary || event.button !== 0) return;
  suppressClick = false;
  drag = { id:event.pointerId, x:event.clientX, y:event.clientY, lastX:event.clientX, time:performance.now(), velocity:0, distance:0, moved:false };
});
stage.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  const now = performance.now();
  const dt = Math.max(8, now - drag.time);
  drag.velocity = drag.velocity * .45 + (event.clientX - drag.lastX) / dt * .55;
  drag.lastX = event.clientX;
  drag.time = now;
  drag.distance = event.clientX - drag.x;
  if (!drag.moved && Math.abs(drag.distance) > Math.max(7, Math.abs(event.clientY - drag.y))) {
    drag.moved = true;
    stage.setPointerCapture(event.pointerId);
  }
  if (drag.moved && !motion.matches) {
    cylinder.classList.add("dragging");
    cylinder.style.setProperty("--angle", (-slide * step + drag.distance * .35) + "deg");
  }
});
function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  const dx = drag.distance;
  const impulse = motion.matches || performance.now() - drag.time > 115 ? 0 : drag.velocity * 145;
  const projected = dx + Math.max(-240, Math.min(240, impulse));
  const delta = drag.moved && event.type === "pointerup" && Math.abs(dx) > 24
    ? Math.max(-3, Math.min(3, Math.round(-projected / 125) || -Math.sign(dx))) : 0;
  suppressClick = drag.moved;
  drag = undefined;
  cylinder.classList.remove("dragging");
  rotate(delta, delta !== 0);
  if (suppressClick) window.setTimeout(() => { suppressClick = false; }, 0);
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);
motion.addEventListener("change", () => reveal?.cancel());
search.addEventListener("input", () => filter());
genre.addEventListener("change", () => filter(true));


const wipe=document.querySelector("#wipe");
function illuminate(show,sting) {
  document.documentElement.style.setProperty("--ambient",show.palette[1]);
  document.documentElement.style.setProperty("--ambient-base",show.palette[0]);
  const title=document.querySelector("#eyecatch-title");
  title.textContent=show.title;
  if(!sting||document.hidden||motion.matches)return;
  bumper?.cancel();
  bumper=title.parentElement.animate([
    {opacity:0,clipPath:"polygon(0 0,0 0,25% 100%,0 100%)"},
    {opacity:1,clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",offset:.30},
    {opacity:1,clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",offset:.68},
    {opacity:0,clipPath:"polygon(75% 0,100% 0,100% 100%,100% 100%)"}
  ],{duration:540,easing:"cubic-bezier(.22,1,.36,1)"});
  for(const [i,note] of [0,4,7].entries())setTimeout(()=>{if(lastTitle===show.id)window.studio.play(note);},i*34);
}
const scan = document.querySelector("#scan");
const chroma = document.querySelector("#chroma");
const sceneButtons = [...document.querySelectorAll("[data-scene]")];
function updateProjection() {
  if(!focusedShow)return;
  const name=sceneButtons[currentScene-1].textContent;
  for(const button of sceneButtons)button.setAttribute("aria-pressed",String(Number(button.dataset.scene)===currentScene));
  document.querySelector("#episode-frame").textContent=name;
  document.querySelector("#episode-note").textContent=focusedShow.scene+" · "+name;
  window.cinema.update(focusedShow,currentScene,Number(scan.value)/100,Number(chroma.value)/100,Number(wipe.value)/100);
  wipe.parentElement.style.setProperty("--wipe",wipe.value+"%");
}
for(const button of sceneButtons)button.addEventListener("click",()=>{
  currentScene=Number(button.dataset.scene);
  updateProjection();
  window.studio.play(currentScene*2);
});
scan.addEventListener("input",updateProjection);
chroma.addEventListener("input",updateProjection);
wipe.addEventListener("input",updateProjection);

const beams = document.querySelector("#beams");
const light = beams.getContext("2d");
let beamFrame = 0;
let stageVisible = false;
let width = 0;
let height = 0;
function drawBeams(ms) {
  beamFrame = 0;
  if (!light || !width || !height) return;
  const time = motion.matches ? 0 : ms * .00038;
  light.clearRect(0, 0, width, height);
  light.globalCompositeOperation = "screen";
  for (let i = 0; i < 4; i++) {
    const x = width * (.16 + i * .22);
    const sweep = Math.sin(time + i * 1.6) * width * .12;
    const gradient = light.createLinearGradient(x, 0, width * .5, height * .9);
    gradient.addColorStop(0, (focusedShow?.palette[i % 2 ? 1 : 2] || "#e11d48") + (i % 2 ? "46" : "4e"));
    gradient.addColorStop(1, "#6d123500");
    light.fillStyle = gradient;
    light.beginPath();
    light.moveTo(x - 6, 0);
    light.lineTo(x + 6, 0);
    light.lineTo(width * .75 + sweep, height * .85);
    light.lineTo(width * .22 + sweep, height * .85);
    light.closePath();
    light.fill();
  }
  light.globalCompositeOperation = "source-over";
  if (!motion.matches && stageVisible && !document.hidden) beamFrame = requestAnimationFrame(drawBeams);
}
function syncStage() {
  if (beamFrame) cancelAnimationFrame(beamFrame);
  beamFrame = 0;
  if (!document.hidden) drawBeams(performance.now());
}
new ResizeObserver(() => {
  if (!light) return;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  width = stage.clientWidth;
  height = stage.clientHeight;
  beams.width = Math.round(width * dpr);
  beams.height = Math.round(height * dpr);
  light.setTransform(dpr, 0, 0, dpr, 0, 0);
  syncStage();
}).observe(stage);
new IntersectionObserver(([entry]) => { stageVisible = entry.isIntersecting; syncStage(); }).observe(stage);
document.addEventListener("visibilitychange", () => { syncStage(); });
motion.addEventListener("change", () => { syncStage(); });
for(const tag of [...new Set(shows.flatMap(show=>show.tags))].sort((a,b)=>a.localeCompare(b,"pt-BR"))) {
  if([...genre.options].some(option=>option.value===tag))continue;
  genre.add(new Option(tag,tag));
}
updateSaved();
rotate(0);
filter();
