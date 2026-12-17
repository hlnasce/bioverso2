# BIOVERSO — Fase 8, Etapa I: validação final integrada

## Estado

A suíte automatizada de regressão passou em 17/12/2026. Esta etapa aguarda a validação manual integrada e a aprovação de Hugo. Não altera funcionalidades do laboratório; reúne os testes existentes e um roteiro final para o Professor BIOVERSO.

## Preparação no Windows

1. Faça uma cópia de segurança da pasta de teste atual.
2. Extraia o pacote da Etapa I em uma pasta separada.
3. Copie o conteúdo da pasta principal do pacote para a pasta de teste, preservando subpastas e autorizando a substituição dos arquivos.
4. Abra o CMD nessa pasta e execute:

```cmd
npm test
```

5. Se todos os testes passarem, inicie o servidor:

```cmd
npm run teacher:dev
```

6. Mantenha a janela aberta e acesse [http://127.0.0.1:8787/](http://127.0.0.1:8787/). Use o Ollama local já configurado com `qwen2.5:3b`.

Se a porta `8787` já estiver em uso, não inicie uma segunda instância: atualize a página que já está aberta. Se o servidor não estiver ativo, encerre a instância antiga apenas se souber qual janela a iniciou e então inicie uma só instância.

## Roteiro de validação manual

Use perguntas genéricas, sem nomes, e-mails, matrícula, dados de saúde ou outras informações pessoais.

1. **Conversa digitada:** no modo Professor e nível Descoberta, pergunte “O que fazem os ribossomos?”. Confirme que a pergunta e a resposta aparecem no chat.
2. **Entrada por microfone:** ative o botão de pergunta por voz, diga “Qual é a função do nucleoide?” e confirme que a transcrição aparece como mensagem e recebe resposta. Depois desligue o microfone e confirme que o campo de texto continua disponível.
3. **Síntese de voz:** com a síntese ativada, verifique se a resposta é falada e continua visível por escrito. Desative a síntese e confirme que a conversa digitada ainda funciona.
4. **Estratégias pedagógicas:** experimente Investigação, Aula guiada e Desafio. Observe se fazem perguntas ou oferecem pistas conforme o modo; não devem afirmar que observaram ações inexistentes nem atribuir nota.
5. **Níveis:** repita uma pergunta nos níveis Investigação e Aprofundamento. A profundidade deve mudar sem inventar uma avaliação do estudante.
6. **Contexto do laboratório:** selecione uma estrutura, por exemplo ribossomos, e envie uma pergunta pertinente. Confira o indicador de contexto e se a resposta pode se referir à estrutura selecionada.
7. **Limpar conversa:** use o controle para limpar o histórico e confirme que as mensagens desaparecem da página.
8. **Permissão negada (opcional):** se quiser verificar o tratamento de erro, bloqueie o microfone nas permissões do navegador e tente ativá-lo. O texto digitado deve continuar funcionando.

As respostas do modelo podem variar; avalie se o fluxo funciona, não se a mesma formulação aparece sempre. A correção científica e pedagógica das respostas geradas requer revisão humana especializada e não é certificada por esta etapa.

## O que a suíte automatizada verifica

- Integridade da base científica (11 estruturas, 8 conceitos, 5 FAQs e 5 referências).
- Validação de entradas, fundamentação científica, limites de incerteza, estratégias pedagógicas, serviço local e integração do chat.
- Integração multimodal e limites do contexto compartilhado.
- Fluxos de voz simulados, 11 testes unitários de gestos e verificações de AR para sessão, escala, posicionamento e integração estática.
- Proteções do servidor local: cabeçalhos, origem, limites de requisição e frequência, cache, métodos e arquivos sensíveis.

Os testes automatizados de voz e Ollama usam simulações. Eles não acessam o microfone real, não avaliam a qualidade das respostas de uma inferência real e não substituem WebXR em aparelho físico.

## Limites e itens ainda não certificados

- Compatibilidade física de AR depende do aparelho e do navegador; os testes automatizados não substituem testes WebXR em cada dispositivo.
- A revisão científica/pedagógica por docente ou especialista ainda é necessária.
- O servidor BIOVERSO e o Ollama permanecem locais. Não exponha as portas à internet nem use este servidor de desenvolvimento como serviço público.
- A Etapa I não inclui avaliação formal, notas, relatórios de desempenho, publicação nem certificação jurídica/LGPD.

## Aprovação

Depois do roteiro, informe **“Etapa I aprovada”** ou envie a mensagem exata de erro e, se possível, uma captura sem dados pessoais. Não publique o pacote; a publicação só acontece mediante pedido explícito separado.
