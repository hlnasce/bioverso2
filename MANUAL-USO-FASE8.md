# BIOVERSO — Manual de uso da Fase 8

Este manual orienta a execução local do Professor BIOVERSO e a validação de seus recursos. A interface pública do laboratório continua separada do servidor local do professor.

## 1. Preparar o computador

1. Extraia o pacote recebido para uma pasta de sua escolha. Preserve a estrutura de pastas.
2. Instale Node.js 18 ou superior e Ollama, caso ainda não estejam instalados.
3. Abra o Ollama e, no terminal, confirme que o modelo padrão está disponível:

```cmd
ollama list
```

Procure `qwen2.5:3b`. Se não estiver listado, obtenha esse modelo pelo Ollama antes do teste. A primeira transferência precisa de internet e espaço em disco. A inferência depois é local, sem tarifa por chamada de API.

## 2. Executar no Windows

1. Abra o CMD ou PowerShell na pasta que contém `package.json` e `index.html`.
2. Execute os testes automatizados:

```cmd
npm test
```

3. Se todos terminarem sem falhas, inicie o servidor local:

```cmd
npm run teacher:dev
```

4. Mantenha essa janela aberta e abra no mesmo computador [http://127.0.0.1:8787/](http://127.0.0.1:8787/).
5. Role até **Professor BIOVERSO**. Deixe o Ollama aberto para perguntas reais.

Para encerrar o servidor BIOVERSO, volte à janela em que foi iniciado e pressione `Ctrl+C`. Não feche a janela enquanto estiver usando o professor.

### Se a porta já estiver ocupada

- **Porta 8787:** normalmente já existe um servidor BIOVERSO em execução. Não inicie outro; atualize a página. Se ela não carregar, feche a instância antiga apenas se identificar a janela que a iniciou e então inicie uma única instância.
- **Porta 11434:** normalmente o serviço Ollama já está em execução. Não abra uma segunda instância; confira `ollama list` e teste o modelo.

## 3. Usar a conversa

- **Texto:** escreva uma pergunta de Biologia e envie. A pergunta e a resposta devem aparecer no histórico temporário do chat.
- **Modo:** escolha Professor, Investigação, Aula guiada, Desafio ou Revisão personalizada. Cada opção orienta a forma de ensinar, não uma avaliação do estudante.
- **Nível:** Descoberta, Investigação ou Aprofundamento ajusta a linguagem e a profundidade da explicação.
- **Contexto do laboratório:** selecione uma estrutura e faça uma pergunta relacionada. A interface indica o contexto limitado enviado.
- **Limpar conversa:** apaga o histórico temporário exibido e usado como contexto recente.
- **Microfone:** use o botão de pergunta por voz e permita o acesso se quiser. A transcrição deve aparecer como texto no chat; a resposta continua visível. Se a síntese estiver ativada e disponível, ela também pode ser falada.
- **Alternativa:** se microfone ou síntese não estiver disponível, continue usando o campo de texto e a resposta escrita.

Para validação pedagógica, experimente uma pergunta factual, uma comparação e um pedido para explicar de forma mais simples. As respostas podem variar; verifique se são pertinentes e se o modo escolhido influencia a condução. O modelo pode errar, então não trate uma resposta como fonte científica final.

## 4. O que deve e o que não deve acontecer

**Comportamentos esperados:** responder às perguntas digitadas; encaminhar fala reconhecida como texto ao mesmo chat; preservar a resposta escrita quando a síntese estiver desativada; adaptar a estratégia ao modo e ao nível; usar apenas o contexto permitido do laboratório; permitir apagar a conversa.

**Não faz parte da Fase 8:** notas, correção formal, certificação de aprendizagem, acompanhamento entre sessões, perfil permanente, conta de estudante, relatório escolar ou comandos arbitrários da IA para controlar o modelo 3D. Isso não deve ser apresentado como implementado. A avaliação formal é parte da Fase 9.

## 5. Solução de problemas

### A pergunta aparece, mas não vem resposta

1. Confirme que a janela de `npm run teacher:dev` continua aberta.
2. Rode `ollama list` e verifique se `qwen2.5:3b` (ou o modelo configurado) aparece.
3. Teste o próprio modelo no terminal:

```cmd
ollama run qwen2.5:3b
```

Digite uma pergunta simples. Se não responder, a falha está na execução do modelo no Ollama — não no microfone. Feche programas pesados e tente novamente; não altere a configuração do pacote sem decidir qual modelo usar.

Se o modelo responde no terminal, atualize a página local e tente outra pergunta. Se persistir, anote a mensagem exata do chat e da janela do servidor; remova nomes e outros dados pessoais de qualquer captura enviada para suporte.

### Mensagem de serviço indisponível

Confira primeiro o Ollama e o servidor BIOVERSO no mesmo computador. A mensagem do chat pode ser genérica; o resultado de `ollama list`, o teste `ollama run` e a mensagem no terminal ajudam a localizar a falha.

### Microfone não transcreve

Confira a permissão de microfone do navegador e do sistema, o idioma de reconhecimento disponível e se o recurso funciona nesse navegador. O reconhecimento depende do serviço de fala disponibilizado pelo navegador e pode exigir conexão à internet; a digitação permanece disponível.

### Síntese não fala

Confira se a síntese está ativada e se o navegador oferece uma voz. A resposta deve continuar visível em texto mesmo quando não há voz audível.

### Página local não abre

Confirme que o servidor foi iniciado na pasta correta e que a janela continua ativa. Use o endereço `http://127.0.0.1:8787/` no mesmo computador; este pacote não disponibiliza o backend local para outros dispositivos.

## 6. Privacidade, dados e custos

- As perguntas e o contexto permitido são enviados ao Ollama local por padrão. O servidor BIOVERSO não persiste conversas; o histórico usado para contexto fica temporariamente na página e some ao limpar ou fechar.
- O áudio bruto não é armazenado pelo BIOVERSO. Conforme o navegador, o reconhecimento de fala pode processar a fala por um serviço externo.
- Imagens e landmarks de mão não são enviados ao Professor BIOVERSO. Recursos opcionais de gestos e AR podem baixar arquivos de provedores externos; detalhes estão nos relatórios anteriores e no aviso da interface.
- Não digite informações pessoais ou sensíveis.
- Não há cobrança por chamada de IA na configuração local. Permanecem custos indiretos possíveis de energia, hardware, armazenamento e download inicial do modelo.
- Antes de usar com estudantes, a instituição deve revisar privacidade, permissões, provedores externos, retenção no navegador e requisitos aplicáveis. O pacote não é certificação legal, auditoria ou declaração de conformidade LGPD.

## 7. Testes automatizados e limites

O comando `npm test` verifica a base científica e módulos do professor, serviço local, interface do chat, fluxo multimodal, lógica de voz, gestos e integração estática/sessão de AR. Os testes de voz e Ollama usam simulações; não abrem microfone, não avaliam alto-falantes e não fazem uma inferência real. Os testes de AR não substituem WebXR em dispositivos físicos.

A compatibilidade de gestos e AR varia por navegador e aparelho. As pendências de validação de hardware das Fases 5–7 não são resolvidas pela documentação da Fase 8. A revisão científica e pedagógica por docente ou especialista humano também continua necessária.

## 8. Limite de uso e publicação

Use somente para desenvolvimento e validação no computador local. Não exponha `127.0.0.1:8787` nem `127.0.0.1:11434` para a rede ou internet. GitHub Pages hospeda arquivos estáticos e não executa o servidor Node/Ollama deste pacote.

A Fase 8 não foi publicada. Qualquer publicação exige decisão explícita posterior e uma arquitetura de servidor apropriada, além das revisões de segurança, privacidade, uso escolar e custos.
