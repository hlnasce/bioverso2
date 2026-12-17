# BIOVERSO — Fase 8, Etapa C: provedor de IA local

## Estado desta etapa

O backend Node.js agora usa **Ollama**, que executa um modelo no próprio computador. O padrão é `qwen2.5:3b`, configurável localmente. O BIOVERSO não faz chamadas à OpenAI nem a outro serviço de IA hospedado nesta configuração, portanto não há cobrança por chamada de API. Isso não significa custo total zero: o computador consome energia, precisa ter recursos adequados e o download inicial do modelo requer internet.

A Etapa D adiciona uma interface de conversação textual conectada ao backend local. A contextualização automática da estrutura selecionada e das ações realizadas ainda pertence à Etapa E. Os testes automatizados simulam a resposta local e não confirmam a qualidade nem o desempenho do modelo real.

## Requisitos

- Node.js 18 ou superior.
- Ollama instalado e executando no computador local.
- Modelo configurado baixado uma vez. A primeira transferência requer acesso à internet.
- Hardware suficiente para executar o modelo; velocidade e memória necessárias variam conforme o computador.

Não há dependências npm adicionais e não é necessária chave de API.

## Preparação no Windows

1. Instale o Ollama pelo site oficial: https://ollama.com/download.
2. Abra o PowerShell e baixe o modelo padrão:

   ```powershell
   ollama pull qwen2.5:3b
   ```

   Se o serviço não estiver ativo após a instalação, inicie-o com `ollama serve` em outra janela do terminal. O servidor do BIOVERSO e o Ollama devem permanecer em execução durante o teste.
3. Extraia o pacote, abra o PowerShell na pasta extraída e crie a configuração local:

   ```powershell
   Copy-Item .env.example .env
   ```

   O exemplo já aponta para o Ollama local e seleciona `qwen2.5:3b`; não inclua chaves secretas.
4. Execute os testes automatizados:

   ```powershell
   npm test
   ```
5. Inicie o servidor BIOVERSO:

   ```powershell
   npm run teacher:dev
   ```
6. Abra `http://127.0.0.1:8787/`. O estado do backend BIOVERSO pode ser conferido em `http://127.0.0.1:8787/api/teacher/health`; essa verificação não confirma que o Ollama está ativo nem que o modelo já foi baixado.
7. Na página local, abra a seção Professor BIOVERSO e envie uma pergunta. Para testar a rota diretamente pelo terminal, também é possível abrir outro PowerShell e executar:

   ```powershell
   Invoke-RestMethod -Uri http://127.0.0.1:8787/api/teacher/chat -Method Post -ContentType 'application/json' -Body '{"message":"Explique o nucleoide em uma frase."}'
   ```

Se a porta 8787 estiver ocupada, configure `PORT` no `.env` e use a porta escolhida. Para parar os servidores, pressione `Ctrl+C` nas respectivas janelas.

## API local e proteção

`POST /api/teacher/chat` aceita `message`, `history`, `mode`, `level` e contexto limitado do laboratório. A aplicação seleciona itens da base científica e os envia ao modelo como instruções/contexto. O adaptador recusa qualquer `OLLAMA_BASE_URL` que não seja loopback (`localhost`, `127.0.0.1` ou `::1`), para que os dados da conversa não sejam encaminhados por uma URL remota configurada acidentalmente.

O servidor BIOVERSO escuta somente em `127.0.0.1`, valida host/origem, limita o tamanho das requisições e aplica limite local de uso. O histórico da conversa é mantido apenas na memória da página, limitado às últimas seis mensagens e apagado ao limpar a conversa ou fechar a página; o backend BIOVERSO não o grava. O texto é enviado ao serviço local do Ollama; confirme que ele está rodando no mesmo computador e não exponha a porta do Ollama ou do BIOVERSO à rede.

## Correção incluída nesta revisão

O teste do servidor local agora converte a URL do projeto para um caminho de sistema operacional compatível com Windows, corrigindo o erro `ENOENT` observado durante a execução da suíte nessa plataforma.

## Limites e ressalvas

- Esta entrega executa o modelo localmente; não cria uma hospedagem pública nem fornece serviço para uma turma em vários dispositivos.
- O teste de integração do provedor usa transporte simulado. **Não executei inferência real com o Ollama neste ambiente.** A validação do modelo local depende de você seguir os passos acima.
- A qualidade das respostas varia por modelo e hardware. O uso da base científica como contexto não equivale a validar semanticamente cada resposta.
- A base científica ainda aguarda revisão humana especializada.
- `localhost` e o loopback são adequados apenas para desenvolvimento local. O servidor HTTP desta etapa não é configuração de produção.
- A interface textual básica está implementada na Etapa D. O motor pedagógico completo, o contexto automático de seleção/ações e as integrações pedagógicas com voz, gestos e AR pertencem às etapas seguintes.

Consulte `docs/FASE8-CUSTOS-E-LIMITES.md` para o registro de custo e limites desta opção.
