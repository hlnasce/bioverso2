# BIOVERSO — Fase 8, Etapa E: contextualização do laboratório

## Estado

Implementada e aprovada por Hugo após teste local em 15/12/2026. A Etapa F foi iniciada após essa aprovação explícita.

## Implementado

- A interface lê o estado público já exposto por `window.bioverso3D.getState()` e o histórico recente do `window.bioversoInteraction.getHistory()`.
- Antes de cada pergunta, envia ao backend um retrato mínimo: identificador do laboratório, ID estável da estrutura selecionada, até seis ações recentes reconhecidas por uma lista permitida e estado booleano de AR.
- A interface exibe qual contexto está sendo enviado, atualizando-o durante a exploração.
- O histórico das ações é convertido de rótulos internos para tipos padronizados; rótulos desconhecidos ou sem estrutura identificável são descartados.
- A validação do servidor já existente confere IDs e tipos de ação com a base científica e rejeita campos desconhecidos. As instruções científicas existentes incluem seleção, ações recentes, perfil esquemático e estado AR.
- Nenhuma imagem, quadro de câmera, áudio, nome, e-mail ou identificador do estudante é lido ou transmitido. A conversa continua temporária e não persistida pelo BIOVERSO.
- O modelo de IA permanece sem acesso direto ao motor 3D e sem ferramenta de execução de comandos.

## Arquivos alterados

- `assets/teacher-chat-core.mjs`
- `assets/teacher-chat.js`
- `assets/teacher-chat.css`
- `server/teacher-input.mjs` (allowlist de gestos registrada)
- `index.html`
- `tests/teacher-chat.test.mjs`
- `package.json` (versão 0.8.2)

## Testes executados e resultados

- `npm test`: passou integralmente.
- Base científica: verificador confirmou 11 estruturas, 8 conceitos, 5 FAQs e 5 referências.
- Professor/contexto: validação da entrada, grounding, adaptador Ollama simulado, servidor, seleção identificada, ações permitidas, estado de AR, rejeição de estrutura forjada e entrega dos recursos estáticos passaram.
- Voz: 25 frases e verificações adicionais passaram; reconhecimento e síntese foram simulados, sem acesso a microfone real.
- Gestos: 11/11 testes unitários passaram.
- AR: 8 verificações de sessão, 5 de posicionamento/escala e 9 de integração estática passaram. Não substituem teste em aparelho físico.

Os testes automatizados do provedor usam transporte simulado; não confirmam uma chamada real ao Ollama nesta execução. O teste manual da Etapa E deve ser feito por Hugo no navegador local selecionando uma estrutura e conferindo a resposta contextual. A revisão científica especializada humana continua pendente.

## Limites

- A Etapa E contextualiza estado e ações recentes reconhecidas pelo Interaction Manager, incluindo rotação/zoom gestuais registrados. Interações que não entram no histórico, como manipulações diretas de ponteiro ainda não registradas, não são inferidas.
- A conversa não cria memória pedagógica persistente.
- A IA recebe contexto validado, mas o texto gerado ainda não possui o validador semântico de respostas planejado para etapa posterior.
- O serviço continua restrito a uso local; não é configuração de produção nem publicada.
