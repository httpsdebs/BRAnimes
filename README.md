# BRAnimes

Catálogo de animes com destaque editorial, busca instantânea e filtros por gênero.

## O que mudou

- Hero de Demon Slayer e catálogo com as oito capas do projeto original.
- Busca por título, filtro por gênero e avaliações ilustrativas claramente identificadas.
- Tema escuro de alto contraste, grade responsiva e foco visível pelo teclado.

## Como visualizar

- Página do projeto, quando o GitHub Pages estiver ativo: [BRAnimes](https://httpsdebs.github.io/BRAnimes/).
- Para publicar por branch, abra **Settings → Pages**, selecione **Deploy from a branch** e escolha `main` com a pasta `/(root)`. Se já houver um workflow de Pages configurado, mantenha a origem em **GitHub Actions**.
- Para testar localmente, execute `python3 -m http.server 8000` na raiz e visite [localhost:8000](http://localhost:8000).

## Versão original

[Abrir a versão original](./branimes/ExemploBrAnimes_BASE/galeria.html).

## Interações da sessão

O carrossel cilíndrico aceita arraste, toque horizontal, roda do mouse e setas. A ficha destaca a sinopse e mantém um link para a programação do acervo original. As trocas de gênero e de ficha usam uma revelação geométrica, desativada com movimento reduzido.

## Palco volumétrico

O palco combina feixes em Canvas, reflexos dos pôsteres e projeção com arraste inercial. O painel de detalhes permite ajustar a intensidade das scanlines e o deslocamento cromático. A seleção de episódio muda a prévia gráfica local. Os três estados da prévia são demonstrativos e a programação continua disponível pelo link original. O som da navegação é sintetizado e começa desligado. Capas que falham recebem uma arte procedural local.
