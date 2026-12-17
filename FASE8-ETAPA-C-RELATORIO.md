# BIOVERSO — Fase 8, Etapa C: integração com IA local

**Resultado:** adaptador para Ollama implementado, com testes automatizados usando transporte simulado. O pacote não chama a OpenAI nem outro provedor de IA hospedado, não requer chave e não gera custo por chamada de API. A inferência real no Ollama ainda precisa ser validada no computador de uso.

## Arquivos adicionados ou atualizados

- `server/ollama-provider.mjs` — adaptador modular para a API local de chat do Ollama; permite apenas endpoint loopback.
- `server/index.mjs` — seleciona modelo e endereço local por variáveis de ambiente, com `qwen2.5:3b` como padrão.
- `server/local-server.mjs` — mantém validação, limites, ausência de persistência no backend e mensagens específicas para indisponibilidade/modelo ausente.
- `.env.example` — configuração sem chave de API.
- `docs/FASE8-CUSTOS-E-LIMITES.md` — custos diretos por inferência, custos indiretos, limites e privacidade.
- `README-FASE8-ETAPA-C.md` e `server/README.md` — instruções locais atualizadas.
- `tests/ollama-provider.test.mjs` — testes do adaptador local.
- `tests/local-server.test.mjs`, `tests/teacher-input.test.mjs`, `tests/scientific-grounding.test.mjs` — continuam na suíte desta etapa.

## Arquivos substituídos/removidos

- `server/openai-provider.mjs` e `tests/openai-provider.test.mjs` foram removidos desta versão para evitar uma rota de chamadas pagas ativa no pacote.
- `package.json` foi atualizado para versão `0.8.0` e passa a executar os testes do adaptador Ollama.

Os arquivos do laboratório e os módulos de 3D, Interaction Manager, gestos, voz e AR não foram modificados nesta alteração. A página ainda não possui interface de conversação funcional; isso é da Etapa D.

## Funcionalidades implementadas

- Backend local para `POST /api/teacher/chat` e `GET /api/teacher/health`.
- Adaptador Ollama sem chave de API; modelo padrão `qwen2.5:3b`, substituível em `.env` por outro modelo instalado no Ollama.
- Bloqueio de URLs de provedor não locais para evitar envio remoto acidental de texto e contexto.
- Resposta não transmitida em streaming, limite de saída solicitado de 500 tokens e tempo limite de 90 segundos.
- Mensagens de indisponibilidade e modelo não encontrado.
- Base científica usada como contexto, validação de entradas e contexto limitado, sem ferramentas ou execução direta de comandos 3D.
- Nenhuma conversa gravada pelo servidor BIOVERSO nesta etapa; o serviço funciona apenas em loopback.

## Testes e resultados

A suíte automatizada do pacote foi executada após a adaptação. O adaptador foi testado com `fetch` simulado, incluindo endpoint local, conteúdo de sistema/contexto, resposta, contagem de tokens, ausência de cabeçalho de autenticação, recusa de URL remota, modelo ausente e indisponibilidade. Os testes HTTP do backend e as suítes preservadas de ciência, voz, gestos e AR também foram executados.

**Nenhuma inferência real foi feita com o Ollama durante esses testes.** Eles não validam a instalação no computador do estudante, o consumo de memória, a latência ou a correção pedagógica das respostas do modelo.

## Custos, problemas e limitações

- Não há tarifa por chamada de API no modo local e não há serviço OpenAI no pacote. Energia, hardware e armazenamento/download do modelo são custos indiretos possíveis.
- A primeira obtenção do modelo exige internet; a inferência posterior é executada pelo Ollama local.
- O desempenho depende do computador e do modelo escolhido; a instalação não garante respostas rápidas nem qualidade científica.
- A revisão científica e pedagógica humana da base permanece pendente.
- O backend HTTP está restrito ao próprio computador e não deve ser exposto à rede nem usado em produção.
- A interface conversacional, o motor pedagógico completo e o fluxo de confirmação de ações ainda não estão implementados.

## Próxima aprovação

Etapa C atualizada para uso local sem cobrança por chamada de API. Para validá-la, instale Ollama, baixe o modelo e siga o README. A Etapa D só deve começar após sua aprovação explícita.
