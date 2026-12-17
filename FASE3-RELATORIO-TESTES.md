# BIOVERSO — Fase 3: relatório de testes

**Estado da fase: EM TESTES — aguardando aprovação.**

## O que foi entregue

- Modelo celular tridimensional no formato GLB, integrado à página de laboratório.
- Catálogo com 11 IDs estáveis: cápsula, parede celular, membrana plasmática, citoplasma, nucleoide, DNA cromossômico, ribossomos, plasmídeos, flagelo, fímbrias e pilus.
- Controles de câmera, seleção, realce, ocultação/exibição, transparência, isolamento, separação didática, reunião e restauração.
- Painel contextual com localização, função, curiosidade e referências por estrutura.
- Motor Three.js e módulos auxiliares incluídos localmente, sem dependência de CDN durante o uso.

## Testes executados

| Verificação | Resultado |
|---|---|
| Integridade do arquivo GLB v2 e IDs comparados ao catálogo | **Aprovado**; 11 IDs presentes. |
| Carregamento do GLB, seleção e atualização do painel | **Passou** no autoteste da página. |
| Ocultar e reexibir estrutura | **Passou** no autoteste. |
| Zoom por botões | **Passou** no autoteste. |
| Alteração de transparência do material selecionado | **Passou** no autoteste. |
| Isolamento e restauração do conjunto | **Passou** no autoteste. |
| Separação e reunião animadas | **Passou**; deslocamento demonstrativo de 0,36 unidade e retorno com desvio 0,00 no teste exibido. |
| Ativar e pausar rotação automática | **Passou** no autoteste. |
| Restaurar câmera, visibilidade e montagem | **Passou** no autoteste. |
| Autotestes no navegador Chromium | **10/10** em cada largura testada: 360 px, 768 px e 1.440 px. |
| Verificação visual/responsiva da página | Sem problemas reportados nas larguras 360 px, 768 px e 1.920 px; a versão com autotestes também foi conferida em 360 px, 768 px e 1.440 px. |
| Console e carregamento de recursos da página | Nenhum problema reportado pelo verificador do site; nenhum host externo de recurso necessário. |

## Precisão e limites científicos

O perfil é um **bacilo didático esquemático**, sem espécie, cepa ou tipo Gram declarado. A envoltória é simplificada e não pretende descrever toda a diversidade de envelopes bacterianos; o modelo não está em escala. Cápsula, plasmídeos, flagelo, fímbrias e pilus aparecem juntos como variantes de comparação e estão rotulados como variáveis/contextuais, não como componentes universais de uma mesma bactéria.

O nucleoide é apresentado como região sem membrana que contém o cromossomo; DNA cromossômico e plasmídeos são itens separados. A parede peptidoglicânica e a membrana plasmática são distintas. O conteúdo foi conferido documentalmente com as referências listadas no catálogo e na nota científica; **a revisão por especialista humano em microbiologia ainda está pendente**.

## Limitações e pendências

- Não foram feitos testes em celulares ou tablets físicos; os pontos de 30/60 FPS, memória, bateria e compatibilidade de GPU **não foram medidos**.
- Não foram testados WebXR, câmera, MediaPipe, voz, síntese de fala ou professor com IA nesta fase; não são apresentados como ativos.
- O modelo foi criado proceduralmente em geometria e exportado para GLB; não foi usado Blender, portanto não há arquivo-fonte `.blend`.
- A integração mantém a aplicação estática modular aprovada na Fase 2 e usa Three.js como módulo ES local. Não foi feita migração para React/TypeScript/React Three Fiber; essa é uma adaptação explícita para preservar a aplicação existente.
- A experiência precisa de servidor HTTP local (por exemplo, `python3 -m http.server 8000`); abrir o HTML por duplo clique pode bloquear módulos ES no navegador.

## Critério de conclusão

Os controles principais passaram em autotestes reproduzíveis e o modelo carrega no navegador de validação. A fase permanece **EM TESTES** até a revisão científica humana e, idealmente, a validação em dispositivos físicos; não será marcada como aprovada antes desses pontos e da sua aprovação.
