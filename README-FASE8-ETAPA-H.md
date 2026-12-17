# BIOVERSO — Fase 8, Etapa H: segurança e proteção de dados

## Estado

Implementação técnica e testes automatizados concluídos; Hugo aprovou a etapa após teste local em 17/12/2026. Esta etapa não certifica conformidade jurídica ou institucional.

## O que esta etapa protege

- O servidor do professor continua vinculado somente a `127.0.0.1`; o adaptador aceita apenas Ollama em loopback. Não exponha as portas do BIOVERSO ou do Ollama à rede nem use este servidor como serviço público.
- As respostas HTTP incluem uma política de segurança de conteúdo: scripts locais e os provedores externos necessários aos recursos opcionais; o bloco importmap inline é permitido por hash, sem liberar scripts inline arbitrários. Recursos de câmera e microfone permanecem restritos à própria origem.
- A política reduz o envio de referenciador; também são aplicados proteção contra MIME sniffing, incorporação em frames e políticas de recursos de terceiros.
- A API verifica host e origem, método e tipo de conteúdo; limita o corpo a 16 KiB, a pergunta a 1.200 caracteres e o histórico a seis mensagens; valida modos, níveis e contexto por listas permitidas; limita a frequência de perguntas.
- Respostas da API não são armazenadas em cache. Arquivos de configuração local `.env`, código do servidor e testes não são servidos como arquivos estáticos.
- As perguntas e o contexto limitado são encaminhados ao Ollama local. O BIOVERSO não grava conversas no servidor; o histórico temporário fica na memória da página e desaparece ao limpar a conversa ou fechar a página.
- A preferência de síntese de voz (ativada/desativada, velocidade, volume e voz selecionada) é salva no `localStorage` do navegador. O conteúdo das perguntas e respostas não é salvo ali pelo BIOVERSO.

## Dados e serviços externos

- A entrada por voz usa o reconhecimento disponibilizado pelo navegador; conforme o navegador/provedor, a fala pode ser processada externamente. O BIOVERSO não grava nem armazena áudio bruto.
- O reconhecimento de gestos ocorre no navegador, mas os recursos do MediaPipe podem ser baixados de jsDelivr e do Google Storage. O visualizador AR alternativo pode carregar `model-viewer` de unpkg após ação explícita do usuário.
- Câmera e microfone são solicitados somente quando a pessoa ativa os recursos correspondentes. Imagens e landmarks não são enviados ao professor BIOVERSO.
- Evite inserir nome, e-mail, matrícula, informações de saúde ou outros dados pessoais nas perguntas. O modelo local recebe o texto enviado para gerar a resposta.

## Limites importantes

Este projeto permanece uma versão local de desenvolvimento, sem autenticação de usuários e sem configuração de produção. Antes de usar com estudantes — especialmente menores — a escola ou instituição deve revisar os avisos, as permissões, os serviços externos opcionais, a retenção no navegador/provedor e os requisitos de privacidade aplicáveis. A implementação técnica não substitui avaliação jurídica, encarregado de dados ou aprovação institucional.

## Testes

No PowerShell, dentro da pasta do projeto:

```powershell
npm test
npm run teacher:dev
```

A suíte verifica cabeçalhos, hash do importmap permitido, origem, tipo e tamanho de requisição, rate limit, cache, métodos, bloqueio de arquivos sensíveis e os testes existentes de voz, gestos, AR, IA e base científica. Os testes do serviço de IA usam transporte simulado; eles não substituem o teste manual do Ollama real nem validam política de rede do sistema operacional.

## Aprovação

Hugo confirmou em 17/12/2026 que os testes locais funcionaram corretamente e aprovou a Etapa H. A etapa seguinte é a validação final integrada da Etapa I; sua publicação continua dependendo de autorização explícita.
