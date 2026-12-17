# BIOVERSO — teste local da Fase 3

## Abrir o site no computador

O laboratório usa módulos JavaScript e um modelo GLB local. Por isso, abra o site por um servidor HTTP local, não com duplo clique no `index.html`.

1. Extraia a pasta completa e abra um terminal **na pasta que contém `index.html`**.
2. No Windows, execute `py -m http.server 8000`. Se `py` não estiver instalado, tente `python -m http.server 8000`.
3. No macOS ou Linux, execute `python3 -m http.server 8000`.
4. Mantenha o terminal aberto e abra `http://localhost:8000/` no navegador do mesmo computador.
5. Acesse **Laboratório 01** ou vá diretamente para `http://localhost:8000/#laboratorio`.
6. Para executar o autoteste do navegador, use `http://localhost:8000/?bioverso-test=1#laboratorio`. Ele verifica onze ações, inclusive a seleção por toque no modelo, e mostra o resultado na página.

Para encerrar o servidor, volte ao terminal e pressione **Ctrl+C**. Se a porta 8000 estiver ocupada, use `8001` no comando e no endereço do navegador.

## Controles disponíveis

- **Girar:** arraste com o mouse; em tela sensível ao toque, arraste com um dedo.
- **Zoom:** roda do mouse, pinça de dois dedos ou botões `+` e `−`.
- **Selecionar:** clique/toque numa parte do modelo ou escolha o nome no guia de estruturas.
- **Ocultar/exibir:** use o ícone de olho na lista ou o botão da estrutura selecionada.
- **Isolar:** selecione uma estrutura e escolha “Isolar estrutura”; use “Mostrar todas” para voltar.
- **Transparência:** selecione uma estrutura e mova o controle de transparência.
- **Separar/reunir:** mova o controle de exploração estrutural ou use o botão. A separação é didática, não um processo biológico real.
- **Restaurar:** o botão de reinício reúne as estruturas, as reexibe e restaura a câmera.

O modelo é esquemático e não está em escala. Cápsula, plasmídeos, flagelo, fímbrias e pilus aparecem como variantes didáticas; não são universais nem representam necessariamente uma mesma espécie. A cena não solicita acesso à câmera ou ao microfone.

## Arquivos do modelo

- Modelo binário: `models/prokaryotic-cell/cell.glb`.
- Catálogo e IDs estáveis: `assets/prokaryotic-cell.json`.
- Nota de perfil e referências: `FASE3-MODELO-CIENTIFICO.md`.
- Licença do motor 3D: `assets/THREE-LICENSE.txt`.

Os módulos do motor 3D estão incluídos localmente; o site não precisa baixar bibliotecas de terceiros durante o uso.
