# Relatório Técnico

## Arquitetura do aplicativo

- **Expo Router + React Native**: estrutura em abas (`Scanner`, `Insights`, `Chat`) localizada em `app/(tabs)`.
- **Estado derivado e integrações**:
  - `hooks/useReceipts` assina o Firestore para manter os cupons atualizados.
  - `hooks/useInsights` aciona a IA para gerar recomendações sob demanda.
  - `hooks/useSpendingAlerts` calcula totais mensais e agenda notificações locais.
- **Camada de serviços**:
  - `services/receipts.ts` encapsula a persistência no Firestore.
  - `services/firebaseAiLogic.ts` concentra as chamadas ao modelo `gemini-2.0-flash` e tratamento de erros.
- **Componentização**: `components/*` contém cartões, gráfico (`react-native-chart-kit`) e elementos reutilizáveis com `ThemedView/ThemedText`.
- **Configuração**: `lib/firebase.ts` inicializa o Firebase com variáveis `EXPO_PUBLIC_*`.

## Uso da IA no aplicativo

- **Extração de dados**: `analyzeReceiptImage` envia o cupom em Base64 e exige retorno JSON contendo nome do estabelecimento, categoria, valor, data e hora.
- **Insights financeiros**: `generateFinancialInsights` fornece lista de recibos e recebe resumo + lista de insights classificados por impacto.
- **Chatbot**: `chatWithFinancialCoach` compõe histórico de conversa e últimas despesas para personalizar respostas em português.
- **Tratamento de limitações**: erros `429` são capturados (`GeminiApiError`) e comunicados ao usuário com mensagens amigáveis.
- **Roadmap Firebase AI Logic**: agentes configurados em `constants/firebaseAiAgents.ts` permitirão migrar as chamadas diretas da Gemini Developer API para o fluxo oficial do Firebase AI Logic, mantendo prompts e validações atuais.

## Uso da IA no desenvolvimento (Copilot)

- Ambiente de desenvolvimento com **VS Code + GitHub Copilot**.
- Exemplos de prompts:
  - “Generate a TypeScript type that models Gemini response candidates” → base das interfaces `GeminiCandidate`/`GeminiResponse`.
  - “Suggest a React Native StyleSheet for a horizontal metric card with dark/light support” → ponto de partida para estilos em `app/(tabs)/explore.tsx`.
  - “Draft a prompt instructing Gemini to return only JSON with receipt data” → texto inicial do `systemInstruction` de `analyzeReceiptImage`.
- Copilot auxiliou em refatorações menores (ex.: hooks e mensagens de feedback) e na criação de comentários explicativos pontuais.

## Principais dificuldades e aprendizados

- **Quota da Gemini**: limites de requisição foram atingidos durante testes; solução temporária foi adicionar tratamento de erro e retry manual, com planejamento de migração para Vertex AI ou AI Logic gerenciado.
- **Consistência de JSON**: respostas livres do modelo quebravam o parsing em cenários com texto adicional. Resolvido reforçando o prompt, adicionando `responseMimeType` e validando `JSON.parse`.
- **Notificações no Expo Go**: limitações conhecidas exigem desenvolvimento em build nativo para validar alertas. Documentado no README e considerado em testes.
- **Organização de UI**: uso de tema compartilhado (`Colors`) e componentes temáticos simplificou ajustes visuais entre light/dark.
- **Documentação**: elaboração do README e deste relatório deixou claro o fluxo ponta a ponta e os pontos onde a IA agrega valor ao usuário e ao time de desenvolvimento.

## Próximos passos técnicos

1. Migrar definitivamente as chamadas da Gemini Developer API para o Firebase AI Logic, com autenticação via Firebase Auth ou callable Cloud Functions.
2. Implementar caching de respostas para evitar requisições redundantes e reduzir custo/limites.
3. Adicionar testes end-to-end (Maestro/Detox) cobrindo captura, extração e geração de insights.
4. Instrumentar métricas (ex.: Sentry ou Firebase Analytics) para monitorar uso e erros.
