# BIOVERSO — Fase 8, Etapa F: teste do motor pedagógico

Este pacote implementa estratégias de resposta por modo e nível para o Professor Virtual. A etapa está pronta para teste; ainda aguarda validação e aprovação manual.

## Requisitos

- Windows, macOS ou Linux com Node.js 18 ou superior.
- Ollama instalado e o modelo `qwen2.5:3b` já baixado.
- Para testar respostas reais, deixe o Ollama aberto no mesmo computador. Os testes automatizados não precisam chamar o Ollama.

## Executar no Windows

Abra o PowerShell na pasta que contém `package.json` e `index.html`:

```powershell
npm test
npm run teacher:dev
```

Com a janela do servidor aberta, acesse [http://127.0.0.1:8787/](http://127.0.0.1:8787/) e role até **Professor BIOVERSO**. A primeira resposta pode levar mais tempo enquanto o modelo local carrega.

## Roteiro de teste manual

1. Selecione **Professor**, nível **Descoberta**, e pergunte “O que são ribossomos?”. Verifique se a explicação usa linguagem acessível e responde diretamente.
2. Selecione **Investigação** e pergunte “Como posso investigar a função dos ribossomos neste laboratório?”. Verifique se o professor conduz uma etapa por vez e faz uma pergunta investigativa, sem afirmar que realizou observações.
3. Selecione **Aula guiada** e peça uma explicação sobre o nucleoide. Verifique se apresenta um passo curto e espera uma resposta antes de avançar.
4. Selecione **Desafio** e peça um desafio sobre a diferença entre nucleoide e núcleo. Verifique se oferece pistas antes da solução e não atribui nota.
5. Selecione **Revisão personalizada**, converse sobre um conceito e depois peça uma revisão. Verifique se usa apenas o diálogo visível recente; não deve inferir idade, histórico escolar ou domínio permanente.
6. Repita ao menos uma pergunta nos níveis **Investigação** e **Aprofundamento**. A resposta deve mudar a profundidade sem acrescentar fatos sem apoio na base.
7. Selecione uma estrutura no laboratório e envie nova pergunta. Confira o indicador de contexto e se a resposta se refere à estrutura selecionada quando pertinente.
8. Use **Limpar conversa**. O histórico temporário deve desaparecer; não há memória de longo prazo nesta etapa.

As respostas podem variar entre chamadas. O motor fornece estratégias e limites ao modelo; não é uma garantia de resposta correta nem um avaliador automático.

## O que não está implementado nesta etapa

- Notas, rubricas, correção automática de respostas abertas, prova formal ou relatório de desempenho.
- Perfil persistente do estudante, acompanhamento entre sessões, contas ou armazenamento de conversas.
- Validação semântica automática capaz de certificar que toda resposta gerada está correta.
- Hospedagem pública ou serviço para estudantes em aparelhos diferentes do computador que executa o Ollama.

A base científica ainda precisa de revisão humana especializada. Não exponha as portas do BIOVERSO ou do Ollama à internet.

## Aprovação

Após testar, informe **“Etapa F aprovada”** ou envie uma captura/erro sem dados pessoais. A Etapa G só deve começar depois da aprovação explícita.
