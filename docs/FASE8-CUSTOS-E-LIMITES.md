# Fase 8 — custos e limites do provedor local (Etapa C)

## Custos diretos e indiretos

Esta versão usa Ollama para executar inferência no próprio computador. O BIOVERSO não chama a OpenAI nem outra API hospedada e não há tarifa por chamada de API.

O custo total não é necessariamente zero: o computador consome energia, o modelo ocupa armazenamento, o desempenho depende do hardware e a primeira transferência do modelo requer internet e pode consumir dados. Não há cobrança por token do provedor de IA no modo local.

## Modelo padrão e controles

- Modelo padrão: `qwen2.5:3b`, selecionável por `OLLAMA_MODEL` se outro modelo estiver instalado localmente.
- Endereço padrão: `http://127.0.0.1:11434`; o adaptador recusa URLs que não apontem para loopback.
- O servidor BIOVERSO atende somente `127.0.0.1` e limita chamadas a 6 por minuto por endereço de origem, configurável entre 1 e 60.
- Corpo HTTP limitado a 16 KB; a pergunta e o histórico são validados; o pedido ao Ollama limita a geração a 500 tokens.
- Tempo limite de resposta do modelo: 90 segundos.
- Sem persistência de conversa pelo servidor BIOVERSO nesta etapa.

Os limites locais protegem o serviço, mas não garantem desempenho, disponibilidade ou qualidade de resposta. Esses fatores dependem do Ollama, do modelo instalado e dos recursos do computador. Os testes automatizados usam respostas simuladas; a inferência real ainda precisa ser testada no equipamento do usuário.

## Privacidade e uso com estudantes

As mensagens e o contexto são encaminhados somente ao endpoint local configurado pelo adaptador. Para preservar essa condição, use o Ollama no mesmo computador e não exponha as portas do Ollama ou do BIOVERSO à rede. A instalação do modelo baixa arquivos da internet; isso é diferente das chamadas de inferência, que permanecem locais nesta configuração.

A aplicação não armazena conversas no backend nesta etapa, mas isso não substitui uma avaliação institucional de privacidade. Antes do uso escolar, ainda são necessários revisão das práticas do ambiente, política de dados, consentimento aplicável e análise dos requisitos da LGPD para crianças e adolescentes. Verifique também a licença e a procedência do modelo que escolher.

## Limitações

- A configuração local é para desenvolvimento e validação no próprio computador, não para servir uma turma remotamente.
- O transporte foi testado com simulação; o pacote não declara o Ollama ou o modelo real como testados até que Hugo os execute localmente.
- O uso da base científica como contexto não é garantia semântica de correção. Revisão científica e pedagógica humana continua pendente.
- A interface conversacional, o motor pedagógico completo e a integração contextual de voz, gestos e AR pertencem às etapas seguintes.
