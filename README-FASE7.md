# BIOVERSO — Fase 7: realidade aumentada

## Estado desta entrega

**Implementação integrada entregue para testes; a Fase 7 ainda não está aprovada nem encerrada.** O modo AR espacial principal usa WebXR `immersive-ar` com `hit-test` obrigatório. Não há posicionamento por coordenadas arbitrárias nem simulação de superfície: a célula só pode ser posicionada após um resultado de hit-test do dispositivo.

## Base preservada

A aplicação continua em HTML, CSS e JavaScript modular com Three.js. O mesmo GLB local, catálogo científico, estrutura com IDs estáveis, `InteractionManager`, controles por toque, gestos e módulos da Fase 6 foram preservados. Em AR, a célula carregada é colocada dentro de um nó de transformação espacial; não é carregada uma segunda cópia do modelo para o modo integrado.

Módulos principais:

- `assets/ar-session-service.js` — verifica contexto seguro e suporte declarado pelo navegador; solicita sessão `immersive-ar` exigindo `hit-test`; solicita `anchors`, `local-floor`, `dom-overlay` e iluminação como recursos opcionais.
- `assets/ar-placement-core.js` — limita o maior eixo físico didático do modelo a aproximadamente **8–75 cm**, com início em 28 cm.
- `assets/ar-controller.js` e `assets/ar.css` — estado da interface, consentimento por clique, controles, investigação guiada, alternativa externa e bloqueio temporário da câmera de gestos.
- `assets/cell-viewer.js` — conecta o mesmo renderizador Three.js, GLB e Interaction Manager à sessão XR; retícula por resultado real de hit-test; posicionamento, âncora opcional, raycast de seleção, rotação, escala, reposicionamento e encerramento.
- `assets/gesture-controller.js` — expõe o encerramento da câmera dos gestos e bloqueia sua reativação enquanto a sessão AR estiver ativa.
- `assets/voice-controller.js` — mantém a modalidade de voz utilizável com AR quando o navegador e o aparelho permitirem coexistência.
- `assets/app.js` e `index.html` — navegação para AR, estados honestos de disponibilidade, avisos e painel.

## Caminhos de visualização e limites

### WebXR integrado

Quando `navigator.xr.isSessionSupported('immersive-ar')` confirma suporte, o botão inicia sessão somente após o clique. A API `hit-test` é requerida para permitir posicionamento real; se o navegador não oferecer esse recurso, a sessão falha com mensagem e o laboratório 3D continua disponível. Uma âncora é usada somente se a sessão e o resultado oferecerem Anchors API; caso contrário, o modelo permanece no espaço de referência WebXR, com a estabilidade indicada como dependente do rastreamento do aparelho.

O modo integrado mantém o mesmo Interaction Manager para seleção, destaque, isolamento, transparência, desmontagem e remontagem. Em AR, os comandos existentes de rotação e zoom giram/redimensionam o modelo posicionado; o foco por voz aumenta o modelo e orienta aproximar fisicamente o aparelho para ver detalhes.

### Visualizador alternativo

Depois de clique próprio do estudante, a aplicação carrega o componente público `model-viewer` e usa o mesmo GLB. Ele tenta os modos WebXR, Scene Viewer e Quick Look conforme o dispositivo. No caminho Quick Look, `model-viewer` pode gerar USDZ sob demanda; nenhum USDZ próprio foi incluído nesta entrega. O visualizador alternativo não sincroniza a seleção de cada componente nem as ações do Interaction Manager; a interface o identifica como alternativa limitada, não como equivalente ao laboratório AR integrado.

O código do componente é baixado de `unpkg.com` somente após o clique. A abertura de Scene Viewer ou Quick Look pode sair do contexto BIOVERSO e transferir a URL do modelo ao visualizador/plataforma nativa. A disponibilidade e as condições de privacidade do fornecedor devem ser consideradas pela instituição.

### Dispositivo sem AR

A modalidade tradicional continua sendo um laboratório 3D funcional, sem ser chamada de realidade aumentada. Compatibilidade preliminar do navegador não garante câmera, superfície, estabilidade ou desempenho em aparelho real.

## Privacidade, câmera e gestos

- O BIOVERSO não pede câmera ao carregar a página; o clique em **Iniciar WebXR AR** solicita a sessão e o navegador controla a autorização.
- O código AR não cria nem armazena vídeo/fotografias. O navegador/serviço AR do sistema processa o necessário para rastreamento; não há alegação de processamento inteiramente local em todos os aparelhos.
- A câmera dos gestos é encerrada antes de solicitar WebXR e o controle de gestos fica bloqueado durante a sessão, evitando disputa pelo mesmo dispositivo de vídeo. Ao encerrar AR, a câmera é liberada pelo fim da sessão e gestos podem ser reiniciados manualmente.
- Voz continua disponível pela Web Speech API quando suportada, mas uso simultâneo de áudio e AR depende do navegador/aparelho e precisa de validação física. Texto, toque e teclado continuam como alternativas.
- Para uso com crianças e adolescentes, a instituição deve revisar avisos, consentimento, base legal e condições dos serviços de navegador/AR segundo a LGPD. Este pacote não é certificação jurídica.

## Instalação e teste local

1. Extraia o pacote ZIP.
2. No Windows, abra o terminal na pasta `bioverso` que contém `index.html`.
3. Execute `py -m http.server 8000` (ou `python -m http.server 8000`).
4. Acesse `http://localhost:8000/#laboratorio`.

`localhost` é adequado para abrir a página no mesmo aparelho em desenvolvimento. Para testar WebXR num celular que acessa uma hospedagem, use uma origem HTTPS válida; acesso por IP local pode não ser considerado contexto seguro. É necessário internet para o `model-viewer` alternativo e para o reconhecedor de mãos MediaPipe da Fase 5.

No painel **Em realidade aumentada**:
1. Leia o aviso e toque **Iniciar WebXR AR**; aceite a permissão do navegador.
2. Movimente o aparelho lentamente sobre uma mesa/bancada até o status informar superfície detectada e aparecer o retículo.
3. Toque **Posicionar célula**. Sem retículo de hit-test, o botão não fica habilitado.
4. Use os botões de tamanho/rotação, toque numa estrutura para selecioná-la ou use os comandos de voz se estiverem disponíveis.
5. Para outro ponto, toque **Reposicionar célula** e repita a busca de superfície.
6. Toque **Encerrar AR** ou encerre a sessão pelo navegador. A tela retorna ao laboratório 3D e conserva o estado das estruturas.

## Testes automatizados incluídos

Requer Node.js 18 ou superior. Na pasta do projeto, execute `npm test`.

Os testes verificam lógica de compatibilidade, construção da solicitação `immersive-ar`, exigência de hit-test, recursos opcionais, limites de escala, integração estática com o renderizador/modelo/Interaction Manager, controle de câmera dos gestos e regressões unitárias de voz e gestos. **Eles não criam uma câmera, uma superfície ou uma sessão AR simulada para afirmar posicionamento real.** O hardware AR, estabilidade espacial, saída de áudio simultânea e compatibilidade com iOS/Android dependem de testes físicos.

Consulte `MANUAL-AR-FASE7.md` e `FASE7-RELATORIO-TESTES.md`.
