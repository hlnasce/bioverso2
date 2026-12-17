# BIOVERSO — Fase 7: relatório técnico, testes e compatibilidade

## Resultado e estado

**Fase 7 implementada no pacote integrado e entregue para validação; não aprovada nem concluída em hardware.** A modalidade WebXR usa sessão `immersive-ar` e exige o recurso `hit-test`. O código só posiciona o modelo quando recebe um resultado espacial real do XRFrame; não há coordenada fixa, plano virtual inventado nem teste automatizado que finja ter detectado uma superfície.

## Diagnóstico antes da implementação — Etapa A

O pacote íntegro da Fase 6 recuperado para esta implementação continha o laboratório em HTML/CSS/JavaScript modular, Three.js local, GLB da célula, 11 IDs de estrutura, Interaction Manager central, reconhecimento de gestos MediaPipe da Fase 5 e módulos de voz da Fase 6. O projeto não é React/TypeScript/Vite; a arquitetura JavaScript existente foi preservada.

O renderizador Three.js já existente foi reutilizado e habilitado para XR. O mesmo `cellRoot` é reparentado sob um nó de posicionamento espacial, sem carregar outra cópia para o modo integrado. Não havia modelo USDZ separado. A alternativa usa o visualizador público `model-viewer` após clique explícito; a documentação desse componente descreve geração USDZ sob demanda quando se usa Quick Look sem `ios-src`. Essa alternativa não espelha as ações avançadas do Interaction Manager e fica identificada como externa e limitada.

## Etapas executadas

| Etapa | Implementação | Verificação efetivamente feita | Estado / limitação |
|---|---|---|---|
| **A — Diagnóstico** | Inventariados renderizador, modelo GLB, catálogo, Interaction Manager, câmera de gestos e módulos de voz; identificada a arquitetura real. | Leitura do pacote da Fase 6 e conferência de módulos/IDs do modelo. | Concluída. A plataforma é JavaScript modular, não React. |
| **B — Preparação** | Módulos AR adicionados; escala calculada a partir do GLB original; alternativa `model-viewer` mantém a mesma URL do GLB. | Presença do GLB, dimensões positivas testadas, integração ao nó espacial verificada; carregamento do componente é lazy e externo. | Não foi criado USDZ próprio; Quick Look e o visualizador alternativo dependem do aparelho/rede. |
| **C — Sessão AR** | Detecção de contexto seguro e de `immersive-ar`; solicitação após clique; `hit-test` obrigatório; `anchors`, `local-floor`, `dom-overlay` e iluminação são opcionais. | Testes unitários com adaptador XR simulado verificam parâmetros e ramos de compatibilidade, não iniciam câmera/sessão física. | Inicialização real pendente em aparelho e navegador compatíveis. |
| **D — Posicionamento** | Retícula e resultado de hit-test vêm de `XRFrame.getHitTestResults`; a célula só é posicionada depois de resultado e confirmação de toque/`select`; âncora real é criada se disponível. | Testes estáticos confirmam que posição depende de hit-test e que botão fica desabilitado sem hit; funções de escala/matriz testadas. | Superfície real, estabilidade e reposicionamento precisam de teste físico. Sem Anchors API, usa espaço local WebXR e avisa essa condição. |
| **E — Manipulação** | Escala didática aproximada de 8–75 cm (inicial 28 cm), rotação, seleção por raycast XR, foco, isolamento, transparência, ocultação, desmontagem, remontagem e retorno ao 3D. O histórico captura transformações espaciais. | Testes unitários de limites de escala; checagem estática da conexão ao mesmo GLB/Interaction Manager. | Raycast de estruturas, gesto de toque e estabilidade ao andar ao redor não testados em aparelho. |
| **F — Integração** | A câmera de gestos é parada antes da sessão e bloqueada durante AR; o fim da sessão reabilita o controle de gestos. O painel da Fase 6 mantém voz disponível, se suportada. | 11 testes da lógica unitária de gestos e verificações estáticas de bloqueio/liberação; 25 frases/verificações de voz e testes simulados de API. | Coexistência de voz+AR e áudio com rastreamento de câmera não foi testada fisicamente. Gestos simultâneos com AR são intencionalmente pausados por conflito de câmera. |
| **G — Investigação pedagógica** | Roteiro fechado de cinco etapas: observar, identificar, investigar, experimentar e explicar; ações sobre estruturas reutilizam o laboratório existente. | Conferência do código, conteúdo e guardas de posicionamento/seleção. | Respostas abertas não são avaliadas e professor virtual com IA não foi antecipado. |
| **H — Testes e documentação** | Testes `npm test`, sintaxe de módulos, documentação técnica e manual de estudante/professor. | 8 verificações de sessão/compatibilidade, 5 de escala/posicionamento, 9 de integração estática; regressões de voz e gestos; sintaxe em 32 módulos JavaScript e catálogo JSON presente. | Sem câmera, browser, iPhone, Android ou hardware AR real nesta execução; desempenho físico não medido. |

## Arquivos alterados e novos

**Alterados:** `index.html`, `assets/app.js`, `assets/cell-viewer.js`, `assets/gesture-controller.js`, `assets/voice-controller.js`, `package.json`.

**Novos:** `assets/ar-controller.js`, `assets/ar-session-service.js`, `assets/ar-placement-core.js`, `assets/ar.css`, `tests/ar-session-service.test.mjs`, `tests/ar-placement-core.test.mjs`, `tests/ar-integration.test.mjs`, `README-FASE7.md`, `MANUAL-AR-FASE7.md`.

## Testes realizados nesta entrega

| Teste | Resultado | O que comprova / não comprova |
|---|---:|---|
| `npm test` — voz | **25 frases/verificações de interpretação passaram** | Interpretação e allowlist local; reconhecimento/áudio ainda são testados com API simulada. |
| `npm test` — gestos | **11/11 passaram** | Lógica unitária já existente; não comprova webcam nem gestos simultâneos com AR. |
| AR — sessão/compatibilidade | **8 verificações passaram** | Contexto seguro, detecção, opções requeridas/opcionais e mensagens de erro usando navegador simulado. |
| AR — escala/posicionamento matemático | **5 verificações passaram** | Limites de escala e interpretação de matriz; não comprova que uma superfície tenha sido encontrada. |
| AR — integração estática | **9 verificações passaram** | Uma cena/canvas, reutilização do GLB, hit-test, encaminhamento de controles e coordenação de câmeras no código. |
| Sintaxe JavaScript | **32 módulos validados** | Não substitui execução end-to-end no navegador XR. |
| Catálogo/modelo | **JSON válido e GLB presente** | Confirma os assets do pacote; não mede renderização física. |

## Compatibilidade e desempenho

| Ambiente | Estado desta entrega |
|---|---|
| Navegador sem `navigator.xr` | Detectado como incompatível; laboratório 3D permanece disponível e a alternativa só abre após clique. |
| Navegador que informa `immersive-ar` | Pode habilitar tentativa de sessão; `hit-test`, câmera e rastreamento só se confirmam ao iniciar no aparelho. |
| Android/Chrome com serviços AR compatíveis | Caminho WebXR esperado pela plataforma; **não testado em dispositivo físico nesta execução**. |
| iPhone/iPad | Quick Look pode ser oferecido pelo visualizador alternativo conforme o sistema; geração USDZ sob demanda e posição real **não testadas nesta execução**. |
| Computador desktop | Em geral fica no laboratório 3D/alternativa; `isSessionSupported` decide no próprio navegador, sem presunção por nome do aparelho. |
| Voz + AR | Implementação mantém painel/escuta quando possível; **coexistência física pendente**. |
| Gestos + AR | Não executados simultaneamente: os gestos liberam a câmera antes de iniciar WebXR e ficam bloqueados até encerrar AR. |

O renderizador usa `powerPreference: low-power` e limita o pixel ratio a 1,5; são medidas de contenção, não uma medição de FPS. Consumo de memória, bateria, aquecimento, estabilidade em sessões longas e metas de desempenho ainda precisam ser medidos em aparelhos intermediários.

## Problemas e limitações conhecidos

1. **Teste físico é obrigatório para aprovar a fase.** O ambiente desta execução não forneceu smartphone/tablet AR nem câmera compatível; nenhuma superfície, âncora ou sessão espacial foi apresentada como detectada nesta validação.
2. `navigator.xr.isSessionSupported` é apenas uma indicação preliminar; permissão, feature de hit-test, ARCore/serviço do fabricante, câmera e rastreamento ainda podem falhar.
3. Anchors API é opcional. Quando ausente, o posicionamento usa o espaço local da sessão; estabilidade em movimentação real requer confirmação no aparelho.
4. A alternativa `model-viewer` baixa o componente público do `unpkg.com` após clique e pode sair do BIOVERSO para Scene Viewer/Quick Look. Nessa alternativa não há sincronização de partes nem comandos do Interaction Manager.
5. A coexistência de microfone Web Speech com a sessão de câmera depende do navegador. A instituição deve revisar uso de dados, avisos e consentimento de menores e os termos da plataforma AR conforme LGPD.
6. A revisão científica especializada do modelo e do roteiro continua sendo responsabilidade do professor de Biologia; esta fase não muda o conteúdo biológico do GLB/catalogo.

## Próximos testes para Hugo

1. Extraia o ZIP em uma pasta nova e rode o servidor local conforme `README-FASE7.md`.
2. Para teste WebXR em celular, abra a página por HTTPS num Android/Chrome com serviços AR disponíveis; não use o IP local de uma máquina sem HTTPS.
3. Registre aparelho, versão do sistema, navegador, se a permissão abriu, se `immersive-ar` iniciou, se o retículo encontrou a mesa, se posicionamento/âncora se manteve ao caminhar ao redor, se seleção e desmontagem funcionaram e se encerrar liberou a câmera.
4. Teste voz durante AR e confirme que a câmera de gestos fica parada; ao encerrar AR, reative os gestos manualmente e confira o modelo/histórico.
5. Teste a rota alternativa no iPhone/iPad e confirme se Quick Look abre; no Android sem WebXR, verifique Scene Viewer. Não considere a fase aprovada até esses resultados e a revisão científica serem avaliados.

## Referências técnicas consultadas

- Google AR: [WebXR](https://developers.google.com/ar/develop/webxr) e [Hello WebXR](https://developers.google.com/ar/develop/webxr/hello-webxr).
- Google: [model-viewer — opções de realidade aumentada](https://modelviewer.dev/docs/index.html#augmentedreality).
- Apple Developer: [AR Quick Look Gallery](https://developer.apple.com/quick-look-gallery/).
