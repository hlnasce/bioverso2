# Servidor local BIOVERSO

`npm run teacher:dev` inicia o servidor em `127.0.0.1:8787` por padrão, serve a aplicação estática e disponibiliza `/api/teacher/chat`. O provedor é o Ollama no próprio computador, por padrão em `http://127.0.0.1:11434`, com o modelo `qwen2.5:3b`.

Instale e inicie Ollama, baixe o modelo configurado e só então execute o servidor BIOVERSO. Não é necessária chave de API; nenhuma solicitação é feita à OpenAI. A inferência local não tem cobrança por chamada, embora o computador, energia e download inicial possam ter custos indiretos.

O servidor é apenas para desenvolvimento local. Não o exponha à rede nem use como hospedagem de produção. Consulte `../README-FASE8-ETAPA-C.md` e `../docs/FASE8-CUSTOS-E-LIMITES.md`.
