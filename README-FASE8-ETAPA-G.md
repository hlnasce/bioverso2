# BIOVERSO — Fase 8, Etapa G: integração multimodal

## Estado

Implementada, testada localmente e aprovada por Hugo. A integração não altera nem duplica os serviços de voz, gestos ou AR das Fases 5–7.

## O que foi conectado

- Um botão explícito na conversa do Professor BIOVERSO ativa o reconhecimento de fala já usado pela Fase 6.
- No modo de pergunta por voz, a transcrição é enviada como texto à mesma conversa Ollama local; ela não passa pelo interpretador de comandos 3D.
- A resposta textual do professor também pode ser falada pelo serviço de síntese já existente. Se a síntese não estiver disponível ou estiver desativada, a resposta continua visível no chat.
- Gestos e comandos existentes continuam atualizando a seleção e o histórico do Interaction Manager, que entram no contexto mínimo permitido do professor.
- O estado de AR continua vindo do estado compartilhado do modelo. O serviço recebe somente o sinal booleano e os dados de contexto permitidos; não recebe imagem, vídeo, landmarks das mãos, áudio bruto, identidade ou comandos arbitrários.
- O botão exibe o estado do microfone e permite desligá-lo. A entrada digitada continua disponível como alternativa.

## Executar no Windows

Abra o PowerShell na pasta com `package.json` e rode, um comando por vez:

```powershell
npm test
npm run teacher:dev
```

Deixe o Ollama aberto com o modelo `qwen2.5:3b` já instalado. Acesse [http://127.0.0.1:8787/](http://127.0.0.1:8787/) e role até **Professor BIOVERSO**.

## Roteiro de teste manual

1. Confira que o chat continua respondendo a perguntas digitadas.
2. Clique em **Usar microfone para perguntar** e conceda permissão ao navegador somente se quiser testar fala. Pergunte, por exemplo: “Qual é a função do nucleoide?”.
3. Confirme que a pergunta aparece no chat como texto e que a resposta aparece por escrito. Se a síntese de voz estiver ativada e disponível, a mesma resposta deverá ser falada.
4. Clique em **Desativar microfone** e confirme que a conversa por texto continua funcionando.
5. Na modalidade **Com a voz**, sem ativar o modo de pergunta do chat, teste um comando autorizado — por exemplo, pedir para destacar os ribossomos. Ele deve continuar controlando o laboratório pelo fluxo existente, sem enviar o comando ao chat.
6. Selecione uma estrutura por toque ou gesto, faça uma ação autorizada e confira o contexto exibido no chat. Se o aparelho suportar AR, inicie a sessão e confira que o indicador do contexto muda para AR; não é necessário repetir teste físico de compatibilidade.
7. Teste a alternativa digitada e, se disponível, desligue a síntese de voz nas configurações. A resposta textual não deve desaparecer.

## Limites e privacidade

- O microfone só é solicitado após clique; o navegador pode usar serviço próprio para reconhecimento de fala, conforme suas configurações. O BIOVERSO não grava nem armazena o áudio bruto.
- A IA não aciona gestos, não movimenta o modelo diretamente e não transforma perguntas em comandos 3D. Os comandos por voz existentes continuam sujeitos ao interpretador e à lista autorizada.
- O contexto compartilhado é limitado a identificadores de estruturas, tipos de ações autorizadas e estado AR. Nenhum dado de câmera ou identidade é enviado.
- O servidor e o Ollama continuam locais; não exponha as portas à internet. Respostas e síntese dependem do hardware, do navegador e do modelo instalado.
- A revisão científica/pedagógica humana da base permanece pendente. Avaliação formal, notas e relatórios não estão nesta etapa.

## Aprovação

Após testar, informe **“Etapa G aprovada”** ou envie a mensagem de erro/captura sem dados pessoais. A Etapa H só deve começar depois da aprovação explícita.
