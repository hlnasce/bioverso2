# BIOVERSO — Etapa C: custos e limites da opção local

## Custos

A configuração desta entrega usa Ollama para executar o modelo no computador do usuário. **O BIOVERSO não paga uma tarifa por chamada de API**, não envia solicitações à OpenAI e não contém chave de API.

Isso não significa custo total zero: pode haver consumo de energia, necessidade de hardware com recursos suficientes e uso de armazenamento. O download inicial do modelo requer internet e pode consumir dados da conexão; depois de baixado, o uso de inferência é local.

## Modelo e limites

- Modelo padrão configurado: `qwen2.5:3b`, substituível por um modelo que já esteja instalado no Ollama, via `OLLAMA_MODEL`.
- Endpoint aceito pelo adaptador: somente `localhost`, `127.0.0.1` ou `::1`; uma URL remota é recusada.
- Limite local do BIOVERSO: 6 requisições por minuto por endereço de origem, configurável por `TEACHER_RATE_LIMIT_PER_MIN` (faixa permitida: 1–60).
- Pergunta e contexto têm limites de tamanho; o pedido solicita até 500 tokens de saída.
- Tempo limite do adaptador local: 90 segundos.
- O backend BIOVERSO não persiste conversas nesta etapa.

O limite por minuto é um controle local do BIOVERSO, não uma cota comercial do Ollama. O tempo de resposta, qualidade e recursos necessários dependem do modelo e do computador. Os testes automatizados simulam o transporte; inferência real ainda precisa ser verificada localmente.

## Privacidade e segurança

O serviço BIOVERSO fica vinculado a `127.0.0.1` e o adaptador aceita somente o endereço local do Ollama. Não exponha nenhuma das portas à rede. O HTTP loopback é para desenvolvimento, não para uma implantação pública ou compartilhada.

O texto da pergunta, histórico reduzido e contexto pedagógico são enviados ao Ollama local para a inferência, não a uma API hospedada pelo código desta etapa. Mantenha o Ollama configurado no mesmo computador e use apenas modelos cuja origem/licença sejam apropriadas para o contexto de uso. A revisão institucional de privacidade e os requisitos LGPD para estudantes menores continuam necessários antes de uso escolar.

## Limitações da etapa

Esta opção local não disponibiliza o professor pela internet a uma turma: cada computador precisaria de um serviço e modelo locais ou seria necessária outra arquitetura aprovada, com custos e controles apropriados. A interface ainda não está conectada, a base aguarda revisão especializada e não há validador semântico capaz de assegurar cada resposta.
