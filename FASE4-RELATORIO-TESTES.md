# BIOVERSO — Relatório de testes da Fase 4

**Fase:** 04 — Manipulação avançada do modelo 3D  
**Data:** 14/12/2026  
**Status:** EM TESTES — implementação e testes automatizados concluídos; validação física e revisão especializada ainda pendentes.

## Entregue nesta fase

- BIOVERSO Interaction Manager com estado de estruturas, materiais, câmera, seleção, opacidade, isolamento e deslocamentos.
- Rotação e zoom por mouse/toque e botões de cena; perspectivas geral, frontal, lateral, superior, inferior e interna; foco suave na estrutura selecionada.
- Seleção por lista/cena, destaque individual/contextual, isolamento completo/contextual e identificação dos IDs estáveis.
- Controles reais de visibilidade por estrutura, opacidade individual e exibição de todas/ocultação de todas.
- Separação geral e manual, sequência guiada com pausa, comando para reunir todos os componentes e restauração completa animada.
- Histórico de sessão com desfazer/refazer e atalhos de teclado. As ações não são enviadas a servidor nem gravadas permanentemente.
- Estados compartilhados e comandos centralizados preparados para entradas futuras; voz, gestos e AR continuam fora do escopo desta fase.

## Testes executados e resultados

| Verificação | Resultado |
|---|---|
| Sintaxe dos módulos JavaScript | Aprovada |
| JSON do catálogo científico | Válido; 11 estruturas e 11 IDs únicos |
| Carregamento do GLB e correspondência dos IDs | Aprovado no navegador de teste |
| Autotestes de seleção, visibilidade, opacidade, isolamento, desmontagem, histórico, reassemblagem e restauração | **16/16 passaram** |
| Controle real do ícone de olho (ocultar/exibir) | Aprovado |
| Combinação ocultar + ajustar opacidade + desmontar + restaurar | Aprovada |
| Isolamento contextual e retorno à visualização | Aprovado |
| Perspectiva superior, foco de estrutura e exibição de ID | Aprovados |
| Iniciar e pausar a sequência didática | Aprovado |
| Larguras de viewport sem transbordamento horizontal | Aprovadas em 360, 390, 430, 768, 1.024, 1.366 e 1.920 px |
| Verificação visual e técnica do site | Sem problemas reportados em 375 px e 1.440 px; zero erros de console e zero recursos externos |

Os testes interativos foram executados em Chromium automatizado com renderização WebGL por software. Isso confirma os fluxos de código e os estados da interface no navegador de teste; **não equivale a teste em GPU ou aparelho físico**.

## Problemas encontrados e correções

- A checagem inicial de autotestes sinalizou separação insuficiente porque a animação ainda estava ocorrendo ao ler o estado; a asserção foi alterada para aguardar a posição real do modelo.
- O teste encontrou que a ação de visibilidade da lista precisava de um comando central explícito; `TOGGLE_VISIBILITY` foi adicionado ao Interaction Manager e retestado.
- A reorganização inicialmente não zerava deslocamentos manuais junto com os globais; foi criado o comando de reunir, com estado único e histórico.
- A restauração completa agora interpola estruturas e câmera de volta ao estado-base e finaliza corretamente se outra ação interromper a animação.
- Todos os itens corrigidos passaram na execução final: 16/16.

## Limitações conhecidas e pendências

1. **Hardware:** ainda precisam ocorrer testes em celulares Android/iPhone e tablet físicos. FPS, consumo de memória, comportamento de toque em aparelhos reais e desempenho de GPU não foram medidos nesta sessão.
2. **Revisão biológica:** a revisão do professor de Biologia continua pendente para a espécie/perfil, textos e representação do modelo da Fase 3. Esta fase não altera as afirmações científicas do catálogo.
3. **Visualização interna:** é uma vista didática baseada em ocultar camadas externas e afastar componentes; não representa corte anatômico em escala.
4. **Interações futuras:** AR, rastreamento de mãos, reconhecimento/síntese de voz e professor com IA não foram implementados nem simulados.
5. **Animações e perspectiva:** foram validadas na renderização automatizada; a percepção de fluidez final deve ser confirmada em dispositivos físicos.

## Critério de aprovação

Os testes automatizados, estados combinados, navegação principal e responsividade passaram no ambiente de teste. A fase fica **EM TESTES** até o usuário conferir o pacote localmente e os itens de hardware serem validados em aparelhos reais; a revisão especializada do conteúdo científico permanece a cargo do professor indicado pelo usuário.
