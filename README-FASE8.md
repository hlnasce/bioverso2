# BIOVERSO — Fase 8: Professor Virtual e documentação final

## Estado da fase

As etapas **A a I foram aprovadas por Hugo**. A **Etapa J** reúne o guia de entrada, o manual de uso e o registro final da documentação; ela fica aguardando a revisão e aprovação explícita de Hugo. A Fase 8 é local de desenvolvimento e validação: **não foi publicada**.

A avaliação formal de estudantes e relatórios de desempenho pertencem à Fase 9, que é separada e não está implementada aqui.

## O que esta fase reúne

- **Base científica:** conteúdo estruturado do laboratório para apoiar as respostas.
- **Professor BIOVERSO:** conversa por texto conectada ao Ollama executado no mesmo computador.
- **Contexto limitado do laboratório:** estrutura selecionada, ações recentes permitidas e estado booleano de AR quando disponível.
- **Estratégias de ensino:** modos Professor, Investigação, Aula guiada, Desafio e Revisão personalizada; níveis Descoberta, Investigação e Aprofundamento.
- **Entrada e saída de voz:** a fala pode ser transcrita para a conversa; respostas continuam disponíveis por texto e podem ser faladas pelo recurso de síntese existente.
- **Proteções locais:** limites de entrada, validação de contexto, restrição a loopback, respostas sem cache e ausência de gravação de conversas pelo servidor BIOVERSO.

Consulte `MANUAL-USO-FASE8.md` para instalação, inicialização, uso, privacidade e solução de problemas. Os relatórios técnicos disponíveis (`FASE8-ETAPA-C-RELATORIO.md` até `FASE8-ETAPA-J-RELATORIO.md`) preservam o histórico da fase.

## Requisitos

- Windows, macOS ou Linux com **Node.js 18 ou superior**.
- **Ollama** instalado e em execução no mesmo computador.
- Modelo padrão **`qwen2.5:3b`** instalado localmente, ou outro modelo local corretamente configurado.
- Para baixar o modelo inicialmente, conexão à internet e espaço em disco. Depois, a inferência é local.
- Navegador compatível. Reconhecimento de fala, síntese, câmera, gestos e WebXR dependem também do navegador, das permissões e do dispositivo.

## Iniciar no Windows

Abra o terminal na pasta do projeto (a que contém `package.json`) e execute:

```cmd
npm test
npm run teacher:dev
```

Mantenha aberta a janela do servidor e acesse [http://127.0.0.1:8787/](http://127.0.0.1:8787/). Role até **Professor BIOVERSO**. Para testar uma pergunta real, deixe o Ollama ativo e confirme que o modelo configurado está instalado.

Não inicie uma segunda cópia do servidor se a porta `8787` já estiver ocupada: atualize a página que já está aberta. Para encerrar o servidor iniciado naquele terminal, use `Ctrl+C`.

## Testes e interpretação dos resultados

`npm test` executa os testes da base científica, professor/backend, voz, gestos e AR. Os testes de transporte Ollama e de voz são simulados; eles não substituem uma pergunta real ao modelo, o uso de microfone/alto-falante nem uma sessão WebXR em aparelho físico.

O resultado automatizado mais recente desta versão será registrado em `FASE8-ETAPA-J-RELATORIO.md`. A revisão científica e pedagógica humana continua necessária.

## Segurança, privacidade e limites

- O servidor e a inferência ficam no próprio computador (`127.0.0.1`). **Não exponha as portas do BIOVERSO ou do Ollama à internet, rede escolar ou turma**; este pacote não é hospedagem de produção.
- A conversa é temporária na página e o servidor BIOVERSO não grava as perguntas. O contexto enviado é limitado e validado; não inclui imagem da câmera, áudio bruto, landmarks de mão ou identidade do estudante.
- O navegador pode enviar fala ao serviço de reconhecimento que ele disponibiliza. Recursos opcionais de gestos/AR também podem baixar dependências de provedores externos descritos no manual.
- As preferências de síntese de voz ficam no armazenamento local do navegador; o BIOVERSO não salva nelas o conteúdo das perguntas e respostas.
- Não informe nome, e-mail, matrícula, dado de saúde ou outro dado pessoal no chat.
- O uso escolar, em especial com crianças e adolescentes, depende de revisão institucional de privacidade, serviços externos e permissões. Esta documentação **não é certificação LGPD, auditoria de segurança ou aprovação jurídica**.
- O Professor BIOVERSO não dá nota, não certifica aprendizagem, não mantém perfil permanente e não gera relatórios formais. Esses itens não são parte da Fase 8.

## Publicação

Nada nesta etapa publica ou envia o pacote ao site. O site estático no GitHub Pages não executa este servidor Node nem acessa o Ollama instalado no computador. A publicação exige uma arquitetura de hospedagem adequada, revisão de segurança/privacidade e autorização explícita separada.
