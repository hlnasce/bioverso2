# Manual do BIOVERSO Voice Control

## Para estudantes

1. Abra o laboratório em `localhost` ou no endereço HTTPS da escola e selecione **Com a voz**.
2. Leia o aviso de privacidade. O microfone fica desligado até você tocar em **Ativar microfone** e aceitar o pedido do navegador.
3. Acompanhe o indicador: **Solicitando permissão**, **Escutando**, **Interpretando**, **Executando** ou **Respondendo**. Quando estiver escutando, o indicador e a animação ficam ativos. Para parar, use **Desligar escuta**.
4. Experimente as sugestões ou digite uma frase no campo alternativo. A fala reconhecida aparece separada da intenção interpretada.
5. Veja a legenda da resposta. Em **Configurações de voz e acessibilidade**, escolha uma voz instalada, ajuste velocidade/volume, desative o áudio, repita ou interrompa uma resposta.

### Exemplos

- “Mostre o DNA.” — destaca o nucleoide, onde o DNA cromossômico se organiza no modelo.
- “Explique os ribossomos.” — destaca a estrutura e apresenta a descrição e a função cadastradas.
- “Gire para a esquerda.”, “Gire 90 graus.”, “Aproxime a célula.” e “Olhe de cima.”
- “Isole o flagelo.”, “Oculte os plasmídeos.”, “Mostre novamente a parede celular.”
- “Separe a parede celular.”, “Monte novamente a célula.”, “Volte ao tamanho original.” e “Restaure tudo.”
- “Qual é a diferença entre parede celular e membrana plasmática?”
- “Toda bactéria possui flagelo?” e “Por que esta célula não tem núcleo?”

A separação é uma manipulação visual didática, não uma simulação de dano ou processo biológico. O conteúdo do modelo representa um bacilo esquemático e amplia proporções para facilitar a leitura.

## Usar voz e mãos ao mesmo tempo

1. Selecione **Com a voz** e ative o microfone.
2. Sem desligar a escuta, selecione **Com as mãos** e ative a câmera separadamente.
3. O painel da voz permanece na tela junto do painel de gestos. Os dois controlam o mesmo modelo; comandos de voz aguardam o fim de um gesto antes de mexer na câmera.
4. Se o gesto continuar ativo por mais de cerca de dois segundos, o comando por voz não é executado. Termine o gesto e diga novamente.
5. Para desligar só um dos recursos, use o botão correspondente. Ao mudar para a exploração 3D simples ou realidade aumentada, a escuta de voz é encerrada.

## BIOVERSO VOICE DISCOVERY

Abra **Exploração guiada** e inicie o roteiro. O sistema apresenta cinco etapas com instruções e respostas previamente cadastradas: conhecer a célula, escolher uma estrutura, comparar parede/membrana, separar visualmente a parede e investigar a função da membrana.

O roteiro não é um professor generativo e não avalia respostas abertas. Essa avaliação pertence a uma fase futura; nesta versão, faça perguntas do vocabulário demonstrado.

## Para professores

O catálogo usa as descrições científicas já presentes em `assets/prokaryotic-cell.json`. O nucleoide não é chamado de núcleo; DNA cromossômico é vinculado ao nucleoide; cápsula, plasmídeos, flagelo, fímbrias e pili são descritos como variáveis conforme o perfil didático. A representação amplia proporções e não corresponde a uma bactéria específica.

Antes do uso com turmas, alinhe o aviso e o fluxo de consentimento com a escola. O navegador pode processar a fala por um provedor externo; o BIOVERSO não promete funcionamento offline. Revise compatibilidade e acessibilidade no aparelho da aula.

## Solução de problemas

- **Botão de microfone desativado:** o navegador pode não suportar a API ou a página pode não estar em HTTPS/localhost. Use o campo digitado.
- **Permissão negada:** altere a permissão do site nas configurações do navegador e tente novamente. Não é necessário compartilhar credenciais.
- **Falha de rede/reconhecimento:** a Web Speech API pode depender de serviço do navegador. Tente novamente se houver conexão ou use entrada digitada.
- **Sem resposta falada:** verifique se o áudio está habilitado e se o sistema oferece voz em português. A legenda continua disponível.
- **Comando não compreendido:** escolha uma frase sugerida, diga uma estrutura por vez ou formule explicitamente “compare...” / “explique...”.
- **Gestos e voz disputando a câmera:** conclua o gesto; se o BIOVERSO disser que a ação não foi aplicada, repita o comando depois.
