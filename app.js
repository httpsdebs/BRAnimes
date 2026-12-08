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
  drag = { id:event.pointerId, x:event.clientX, y:event.clientY, distance:0, moved:false };
});
stage.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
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
  const delta = drag.moved && event.type === "pointerup" && Math.abs(drag.distance) > 24 ? Math.round(-drag.distance / 125) || -Math.sign(drag.distance) : 0;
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
rotate(0);
filter();
