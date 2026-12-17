# BIOVERSO — Fase 5: relatório de testes desta entrega

## Resultado
**Primeira entrega funcional para testes**, limitada aos quatro gestos iniciais recomendados: apontar, pinça para seleção, rotação com mão aberta em movimento e zoom com duas mãos. A Fase 5 completa ainda não está encerrada.

## Verificações realizadas

- Sintaxe dos módulos JavaScript: aprovada.
- Testes unitários do classificador, estabilidade temporal, suavização, espelhamento e direção do zoom: **11/11 aprovados**.
- Regressão do modelo e dos controles da Fase 4 no navegador: **16/16 aprovados**.
- Carregamento do modelo local com **11 IDs estáveis**: aprovado.
- Painel de gestos fechado inicialmente e abrindo/fechando ao mudar de modalidade: aprovado.
- Nenhuma chamada à câmera antes do clique explícito em “Ativar reconhecimento”: verificado.
- Fluxo de permissão negada, simulado no navegador: mensagem de recuperação apresentada; câmera não utilizada.
- Comando de zoom gestual encaminhado pelo Interaction Manager, alterando a distância e sendo desfeito pelo histórico: aprovado.
- Larguras de **360, 390, 430, 768, 1.024 e 1.440 px**: sem rolagem horizontal.
- Erros JavaScript durante o teste automatizado do navegador: nenhum.

## Não verificado nesta entrega

- Reconhecimento com câmera e modelo MediaPipe reais: depende de webcam, conexão e permissão no aparelho do usuário.
- Precisão dos gestos, latência, FPS, consumo, aquecimento e desempenho em computadores, celulares ou tablets físicos.
- Diferenças entre navegadores/dispositivos e condições de iluminação reais.
- Medição de luminosidade; a calibração atual apenas conta quadros com mão detectada durante três segundos.

Os testes no navegador usaram um mock para o caminho de permissão negada e não são uma alegação de teste com câmera física. Os testes automatizados não substituem os testes do Hugo em dispositivos reais.

## Problemas encontrados e corrigidos

- Um conjunto sintético de pontos para o teste de pinça não posicionava o polegar suficientemente perto do indicador; o caso de teste foi corrigido. O classificador e os limites definidos permaneceram inalterados.
- Uma primeira revisão visual do link de acesso ao modo mãos revelou marcação residual; a marcação foi limpa e o link passou a ativar o painel.
- Após o teste de câmera do Hugo, o console mostrou que o endereço CDN anterior retornava 404. A versão MediaPipe foi atualizada para 1.2.3 e o carregamento ajustado para o bundle oficial `vision_bundle.mjs`; os testes em webcam real devem ser repetidos com este pacote corrigido.

## Dependências e privacidade

A versão MediaPipe Tasks Vision está fixada em `1.2.3`, carregada sob demanda por CDN pelo bundle oficial `vision_bundle.mjs`, e o modelo de mão é baixado do armazenamento público do MediaPipe. O vídeo é processado no navegador e não é enviado nem gravado pelo BIOVERSO; os provedores recebem apenas as solicitações de download dos ativos. Câmera desligada por padrão; a trilha é interrompida ao desligar ou sair do modo.

## Próximos testes do usuário

1. Abrir o pacote por `localhost` ou HTTPS e selecionar **Com as mãos**.
2. Ativar a câmera, aceitar a permissão e testar apontar, pinça, rotação e zoom com duas mãos.
3. Verificar a liberação da webcam ao usar **Desligar câmera** e ao mudar de modalidade.
4. Repetir em computador e, depois, em aparelhos físicos compatíveis; registrar navegador, condições de luz e qualquer atraso ou gesto falso.
5. Devolver os resultados antes de considerar a Fase 5 concluída.
