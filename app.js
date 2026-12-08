const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const summaries = [
  "Tanjiro enfrenta demônios enquanto procura uma forma de salvar a irmã, Nezuko.",
  "Jovens soldados procuram a verdade sobre as muralhas que os protegem dos titãs.",
  "Izuku Midoriya sonha se tornar herói em uma sociedade onde quase todos têm poderes.",
  "Lucy se une à guilda Fairy Tail e parte em missões com Natsu e seus amigos.",
  "Goku e seus aliados enfrentam guerreiros de outros mundos para proteger a Terra.",
  "Naruto treina para ser reconhecido por sua vila e alcançar o posto de Hokage.",
  "Luffy e sua tripulação atravessam os mares em busca do tesouro One Piece.",
  "Kaneki precisa aprender a viver entre humanos e ghouls depois de sobreviver a um ataque."
];
const cards = [...document.querySelectorAll("[data-genre]")];
const shows = cards.map((card, i) => ({
  card, title: card.dataset.title, genre: card.dataset.genre,
  src: card.querySelector("img").getAttribute("src"), synopsis: summaries[i]
}));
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
  button.addEventListener("click", () => {
    showFeature(show, true);
    document.querySelector("#feature-title").focus({ preventScroll: true });
    document.querySelector(".feature").scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "center" });
  });
  show.card.querySelector(".pad").append(button);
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
  if (!show) return;
  document.querySelector("#feature-title").textContent = show.title;
  document.querySelector("#feature-genre").textContent = show.genre;
  document.querySelector("#feature-image").src = show.src;
  document.querySelector("#synopsis").textContent = show.synopsis;
  document.querySelector("#episode").value = "1";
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
      && (!genre.value || show.genre === genre.value);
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


const projection = document.querySelector(".projection");
const episode = document.querySelector("#episode");
const scan = document.querySelector("#scan");
const chroma = document.querySelector("#chroma");
let scene;
function updateProjection(animate = false) {
  projection.style.setProperty("--scan", Number(scan.value) / 100);
  projection.style.setProperty("--chroma", (Number(chroma.value) / 20).toFixed(2) + "px");
  projection.dataset.episode = episode.value;
  document.querySelector("#episode-frame").textContent = "EP / 0" + episode.value;
  document.querySelector("#episode-note").textContent = "Episódio 0" + episode.value + " em foco · prévia gráfica ilustrativa.";
  if (animate && !motion.matches && !document.hidden) {
    scene?.cancel();
    scene = projection.animate([
      { clipPath:"polygon(0 9%,100% 4%,100% 38%,0 64%)", opacity:.45 },
      { clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)", opacity:1 }
    ], { duration:450, easing:"cubic-bezier(.22,1,.36,1)" });
  }
}
episode.addEventListener("change", () => { updateProjection(true); window.studio.play(Number(episode.value)); });
scan.addEventListener("input", () => updateProjection());
chroma.addEventListener("input", () => updateProjection());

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
    gradient.addColorStop(0, i % 2 ? "#e11d482a" : "#ffc0d340");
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
document.addEventListener("visibilitychange", () => { scene?.cancel(); syncStage(); });
motion.addEventListener("change", () => { scene?.cancel(); syncStage(); });
rotate(0);
filter();
