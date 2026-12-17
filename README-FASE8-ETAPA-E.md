# BIOVERSO — Fase 8, Etapa E

Esta entrega adiciona contexto ao Professor Virtual: estrutura selecionada, ações recentes reconhecidas pelo Interaction Manager e estado de realidade aumentada, quando disponível. O backend local continua usando Ollama. A conversa e os registros continuam temporários nesta sessão.

## Requisitos

- Windows, macOS ou Linux com Node.js 18 ou superior.
- Ollama instalado e o modelo configurado já baixado (padrão do pacote: `qwen2.5:3b`).
- O modelo não deve ser baixado novamente se `ollama list` já mostrar `qwen2.5:3b`.

## Executar

Na pasta do projeto, onde fica `package.json`:

```text
npm test
npm run teacher:dev
```

Mantenha a janela do servidor aberta e abra `http://127.0.0.1:8787/` no navegador.

## Testar o contexto

1. Vá ao laboratório e selecione uma estrutura na lista ou no modelo, por exemplo, “Ribossomos”.
2. Confira abaixo dos controles da conversa se aparece “Ribossomos selecionado”.
3. Faça uma ação registrada no laboratório, por exemplo, focar ou isolar a estrutura; confira se o contador de ações recentes muda.
4. Pergunte: “O que estou observando? Relacione com a função dessa estrutura.”
5. Compare a resposta com a estrutura selecionada. Se estiver em AR, o indicador deve refletir o estado da sessão quando a API pública do visualizador o informar.
6. Selecione outra estrutura e envie uma nova pergunta. O novo contexto é capturado no envio.

## Limites importantes

- O campo de contexto exibe o que será enviado. Só são transmitidos IDs estáveis permitidos, tipos padronizados de ações e um indicador booleano de AR. Não são enviados quadros da câmera, áudio, imagens ou dados de identidade.
- A lista de ações recentes depende do histórico registrado pelo Interaction Manager; ações não registradas são omitidas.
- Testes automatizados simulam o provedor e não confirmam qualidade pedagógica. A validação com o Ollama é manual, no navegador.
- O modelo científico continua com revisão especializada humana pendente.
- Este servidor foi projetado para teste local, não exponha a porta do computador à internet.

A Etapa E foi aprovada por Hugo em 15/12/2026. O motor pedagógico da Etapa F está documentado em `README-FASE8-ETAPA-F.md`.
