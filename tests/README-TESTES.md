# Testes automatizados

Na pasta raiz do projeto, use Node.js 18+:

```text
npm test
```

`npm run test:voz` executa os testes do interpretador, do adaptador de reconhecimento com API simulada e da síntese com vozes simuladas. `npm run test:gestos` roda os 11 testes unitários originais da lógica de gestos. Nenhum desses comandos abre microfone ou câmera.
