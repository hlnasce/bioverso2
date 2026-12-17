# BIOVERSO — Fase 8, Etapa D: conversa textual

## Testar no Windows

Use a pasta deste pacote, sem misturá-la com a versão anterior. O Ollama e o modelo `qwen2.5:3b` já precisam estar instalados e o Ollama deve estar aberto.

1. Se o servidor BIOVERSO da Etapa C ainda estiver rodando, volte à janela dele e pressione `Ctrl+C`.
2. Extraia este pacote completo. Abra o PowerShell na pasta onde estão `package.json` e `index.html`.
3. Rode a suíte automatizada:

   ```powershell
   npm test
   ```

4. Inicie o servidor local atualizado:

   ```powershell
   npm run teacher:dev
   ```

5. Abra `http://127.0.0.1:8787/`, desça até “Professor BIOVERSO” e envie uma pergunta. A primeira resposta pode demorar enquanto o modelo local carrega.
6. Faça perguntas de acompanhamento, experimente os seletores de modo e nível e use “Limpar conversa” para apagar o histórico temporário da página.
7. Deixe a janela do servidor aberta durante o teste. Para encerrar, pressione `Ctrl+C`.

Se a porta `8787` estiver ocupada, encerre a instância anterior do servidor antes de iniciar a nova. Não é necessária chave de API; não exponha as portas do BIOVERSO ou do Ollama à rede.

## O que funciona nesta etapa

- Campo de conversa por texto e envio ao endpoint local `/api/teacher/chat`.
- Renderização segura de mensagens usando texto simples, sem interpretar respostas como HTML.
- Seleção de um dos cinco modos e dos três níveis; os valores são encaminhados ao serviço.
- Histórico temporário apenas em memória, limitado às seis mensagens mais recentes e apagado ao limpar a conversa ou fechar a página.
- Indicador de disponibilidade do servidor, estados de carregamento, respostas de indisponibilidade e controle de tempo limite no navegador.
- Contexto fixo do laboratório procarionte enviado ao backend.

## O que ainda não está implementado

- A interface ainda não recebe automaticamente qual estrutura está selecionada, as ações recentes ou o estado real da sessão AR. Isso pertence à Etapa E.
- A presença dos seletores de modos e níveis não significa que o motor pedagógico completo já esteja implementado; a progressão, os desafios e a revisão personalizada serão desenvolvidos e testados nas etapas pedagógicas seguintes.
- Não há validação semântica automática da resposta nem revisão científica humana concluída.
- Voz, gestos e AR não foram alterados; a integração pedagógica com esses módulos será feita na Etapa H.
- O backend continua restrito ao computador local; este pacote não é hospedagem pública para uma turma.
