const normalize = text => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR").trim();
const search = document.querySelector("#search");
const genre = document.querySelector("#genre");
const cards = [...document.querySelectorAll("[data-genre]")];
function update() {
  let visible = 0;
  for (const card of cards) {
    card.hidden = !normalize(card.dataset.title).includes(normalize(search.value))
      || Boolean(genre.value && card.dataset.genre !== genre.value);
    visible += Number(!card.hidden);
  }
  document.querySelector("#count").textContent = visible
    ? visible + (visible === 1 ? " anime encontrado" : " animes encontrados")
    : "Nenhum anime encontrado.";
}
search.addEventListener("input", update);
genre.addEventListener("change", update);
update();
