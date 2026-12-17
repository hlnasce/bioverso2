# BIOVERSO — Fase 5: controle inicial por gestos

## Teste local

1. Extraia o ZIP mantendo a pasta `bioverso` e todas as subpastas.
2. Abra o terminal dentro da pasta que contém `index.html`.
3. Inicie um servidor local: Windows: `py -m http.server 8000`; macOS/Linux: `python3 -m http.server 8000`.
4. Abra `http://localhost:8000/#laboratorio`.
5. Selecione a aba **Com as mãos** e só então escolha **Ativar reconhecimento de mãos**. O navegador pedirá permissão para a câmera.
6. Para desligar e liberar a webcam, use **Desligar câmera**. Sair da aba de gestos também encerra a câmera.

É necessário estar em `localhost` ou HTTPS e ter acesso à internet para carregar a biblioteca MediaPipe, seus arquivos WASM e o modelo de mão. A inferência e o tratamento dos quadros de vídeo ocorrem no navegador; o projeto não grava nem envia o vídeo. Os pedidos de download da biblioteca/modelo vão aos respectivos provedores de hospedagem.

## Quatro gestos disponíveis nesta entrega

- **Apontar:** move o cursor virtual; a estrutura sob ele recebe indicação visual.
- **Pinça:** seleciona uma vez a estrutura que está sob o cursor, após a confirmação temporal do gesto.
- **Mão aberta em movimento:** gira a célula em horizontal e vertical, com filtragem de movimentos curtos.
- **Duas mãos:** afastá-las aproxima a câmera; aproximá-las afasta a câmera. Os limites do zoom são mantidos.

As ações de rotação e zoom são encaminhadas ao BIOVERSO Interaction Manager e registradas como transações no histórico. As ações de seleção usam o raycasting do mesmo visualizador 3D. Mouse, teclado e toque permanecem disponíveis.

## Controles do painel

- **Pausar/Retomar:** suspende ou retoma o rastreamento; enquanto pausado, a câmera continua ativa.
- **Desligar câmera:** encerra as trilhas de vídeo, fecha o reconhecedor e remove a prévia.
- **Ocultar prévia:** oculta a imagem na tela, sem interromper o processamento local.
- **Sensibilidade:** altera limiares de pinça, deslocamento e zoom.
- **Calibrar por 3 segundos:** verifica se há detecções estáveis durante a janela de calibração; não mede lux nem substitui o teste em condições reais.

## Teste automatizado local da lógica

Com Node.js, na pasta do BIOVERSO, execute: `node --experimental-default-type=module tests/gesture-core.test.mjs`. O teste cobre a classificação básica dos quatro estados de mão, filtro temporal, suavização, espelhamento do cursor e direção do zoom.

## Limites desta entrega

Esta é a primeira fatia funcional da Fase 5, priorizando os quatro gestos iniciais recomendados. Ainda não estão implementados arraste de componentes por pinça, isolamento/ocultação/desmontagem por gesto, seleção manual de câmera, tutorial passo a passo avançado, medição de luz, nem uma matriz validada de navegadores e aparelhos. Não há alegação de FPS ou latência medidos em dispositivos físicos.

As Fases 1–4 usam a aplicação web estática em JavaScript modular e Three.js local. Esta entrega preserva essa base para não substituir o laboratório já testado; não afirma migrá-lo para React/TypeScript/Vite.

O modelo e as dependências visuais do site permanecem locais no pacote. A biblioteca MediaPipe Tasks Vision está fixada na versão 1.2.3 e carregada sob demanda pelo bundle oficial `vision_bundle.mjs`; o modelo de mão é baixado quando a pessoa ativa a câmera.
