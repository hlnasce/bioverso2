# BIOVERSO — Fase 6: comandos de voz

## Estado desta entrega

**Implementação entregue para testes; a Fase 6 ainda não está aprovada nem encerrada.** O reconhecimento real por microfone, a síntese de voz em aparelhos de estudantes e a convivência física com câmera/gestos ainda dependem de testes em navegadores e dispositivos reais.

## Arquitetura preservada

O pacote recebido usa uma página estática em HTML/CSS/JavaScript modular com Three.js e um Interaction Manager já existente. A Fase 6 preserva essa base; não migra o projeto para React/TypeScript. O reconhecimento e a interpretação chamam os comandos reais do mesmo modelo 3D usado por toque e pelos gestos.

Módulos em `assets/`:

- `voice-recognition-service.js` — adaptador da Web Speech API, pt-BR, escuta contínua, resultados parciais/finais, erros e encerramento.
- `voice-command-interpreter.js`, `voice-command-registry.js`, `voice-normalizer.js` — normalização, sinônimos, estruturas e lista fechada de intenções autorizadas.
- `voice-controller.js` — interface, validação, fila, Interaction Manager, respostas e coordenação com gestos.
- `voice-synthesis-service.js` — SpeechSynthesis, seleção de voz, velocidade, volume, repetição e cancelamento.
- `voice-discovery.js`, `voice-responses.js` — roteiro guiado e mensagens científicas previamente cadastradas.
- `voice-permissions.js` — verificações do contexto seguro e disponibilidade das APIs.

## Executar localmente no Windows

1. Extraia o ZIP para uma pasta.
2. Abra o terminal na pasta `bioverso` — a que contém `index.html`.
3. Inicie um servidor local:

   ```text
   py -m http.server 8000
   ```

   Se `py` não estiver disponível, tente `python -m http.server 8000`. Se a porta estiver ocupada, substitua `8000` por `8001`.
4. Abra `http://localhost:8000/` ou vá direto ao laboratório em `http://localhost:8000/#laboratorio`.
5. Se for testar gestos e voz juntos, selecione **Com a voz**, ative o microfone e depois selecione **Com as mãos**. O painel de voz permanece visível enquanto os dois controles estão ativos.

O reconhecimento do microfone exige contexto seguro: `localhost` ou HTTPS. Não abra o `index.html` diretamente pelo Explorador de Arquivos nem use o IP local da rede para o teste de microfone.

## Uso e comandos

- O microfone começa desligado. Somente o botão **Ativar microfone** solicita a permissão ao navegador.
- Ao entrar na modalidade de voz, as frases de exemplo ficam visíveis. Também é possível digitar um comando ou pergunta: isso usa o mesmo interpretador e **não finge reconhecimento de fala**.
- As estruturas são reconhecidas por nomes e sinônimos cadastrados. “DNA” e “material genético” destacam o **nucleoide**; o DNA cromossômico é apresentado como material organizado nessa região, não como um núcleo independente.
- Os comandos de separar/desmontar afastam visualmente as estruturas para fins didáticos; não representam um processo celular real.
- Pedidos com mais de uma estrutura sem intenção de comparação são esclarecidos em vez de executados. Transcrições com confiança baixa, quando o navegador fornece esse valor, pedem confirmação. Confiança não é garantia de transcrição correta.
- Durante um gesto ativo, o comando aguarda até 2,1 s; se o gesto não terminar, a ação não é aplicada e o BIOVERSO pede que o comando seja repetido.

## Privacidade e compatibilidade

A API de reconhecimento disponível é a Web Speech API do navegador (`SpeechRecognition` ou `webkitSpeechRecognition`). O suporte e o provedor variam. **O navegador pode enviar a fala a um serviço externo; esta versão não promete processamento offline nem privacidade integral no percurso do áudio.** O BIOVERSO não cria nem guarda arquivos de gravação ou transcrições. As preferências de síntese são salvas localmente no navegador; o texto de comandos não é persistido pela aplicação.

Se o navegador não oferecer reconhecimento, o botão de microfone fica indisponível e a entrada digitada continua utilizável. A síntese depende das vozes que o sistema operacional/navegador disponibiliza; mesmo sem áudio, as respostas permanecem como legendas. Compatibilidade de Chrome, Edge, Safari, Android e iOS deve ser verificada nas versões e aparelhos de implantação — não foi presumida como universal.

Como haverá estudantes, inclusive menores, a instituição responsável deve revisar previamente o uso do provedor de reconhecimento, avisos, consentimento, base legal, retenção e requisitos aplicáveis da LGPD. Este pacote não constitui certificação de conformidade jurídica.

## Testes automatizados

Requer Node.js 18 ou superior. Na pasta `bioverso`, execute:

```text
npm test
```

Os testes de reconhecimento e síntese usam objetos simulados para testar a lógica; **não abrem microfone nem comprovam que o navegador falará no aparelho**. O teste de gestos cobre a lógica unitária já existente. Testes de voz com microfone, alto-falante, webcam e movimentos simultâneos devem ser feitos em dispositivos reais.

Consulte `MANUAL-VOZ-FASE6.md` para estudantes/professores e `FASE6-RELATORIO-TESTES.md` para resultados, pendências e critérios de validação.
