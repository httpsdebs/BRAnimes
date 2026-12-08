# BRAnimes

Catálogo de oito animes com fichas, carrossel, filtro por gênero e estúdio, ordenação e lista pessoal. O grid tem quatro colunas no desktop, duas no tablet e uma no celular.

- **Ordenar por** oferece Popularidade, Estreia mais recente e A–Z. A ordem de popularidade reflete a posição relativa das séries no recorte de setembro de 2026 de títulos com mais membros no MyAnimeList.
- **Sinopse** abre o palco e a ficha em um modal. **+ Minha Lista** guarda o título neste navegador. Os episódios já marcados em Naruto continuam identificados como parte da série clássica, e novas marcações do card pertencem a Shippuden.
- No card de Naruto Shippuden, País das Ondas é a referência editorial solicitada ao Naruto clássico. A ficha identifica Resgate do Kazekage como o arco inicial de Shippuden.

## Palcos gráficos

O hero usa fBm de três oitavas com distorção de domínio, partículas, feixes anamórficos e ondas que nascem no ponto do clique. O carrossel muda a cor da atmosfera.

O palco de episódio usa um segundo programa GLSL ES 3.00. A cortina divide a retícula P&B do mangá e a cena colorida com linhas de velocidade. Os três atos mudam zoom e energia. Os controles ajustam scanlines, curvatura CRT e deslocamento cromático. O som do topo libera os acordes sintetizados.

Os dois estágios usam WebGL2 com fallback em Canvas 2D, inclusive quando o contexto gráfico cai. A densidade de renderização é limitada a duas vezes a densidade CSS. Os quadros pausam fora de vista ou em aba oculta. Movimento reduzido mantém os estágios estáticos e os controles disponíveis.

[GitHub Pages](https://httpsdebs.github.io/BRAnimes/) · [Referência de popularidade](https://www.jetpunk.com/user-quizzes/1781765/top-200-most-popular-anime) · [Referência de Naruto Shippuden](https://www.tv-tokyo.co.jp/anime/renewal0807/info_dvd/narutoshippuden.html)

Para rodar localmente, use `python3 -m http.server 8000` na raiz.

O pôster local de One Piece usa uma arte da fase de Wano, © Eiichiro Oda / Shueisha, Toei Animation. [Arquivo de referência](https://github.com/QAZIMAAZARSHAD/Movie-Streaming-Website/blob/master/Images/onePiece.jpg).
