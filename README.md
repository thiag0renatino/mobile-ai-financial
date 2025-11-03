# Mobile AI Financial

Aplicativo mobile (Expo + React Native + Expo Router) que digitaliza cupons fiscais, persiste os dados no Firebase Firestore e usa a **Gemini Developer API com o modelo `gemini-2.0-flash`** para extrair informações e gerar recomendações financeiras em linguagem natural.

## Principais funcionalidades

- Captura e upload de cupons fiscais via câmera ou galeria.
- Extração automática de estabelecimento, categoria, valor total, data e hora pelo endpoint `analyzeReceiptImage`, que envia a imagem para o Gemini.
- Armazenamento dos dados normalizados no Firestore, incluindo a imagem original e o JSON bruto retornado pela IA.
- Dashboard com resumo de gastos, gráfico mensal por categoria e geração sob demanda de insights personalizados.
- Alertas de gastos por categoria usando notificações locais (`expo-notifications`) quando o limite mensal é atingido.
- Chatbot financeiro que responde em português com base nos últimos recibos sincronizados.
- Navegação em abas: **Scanner**, **Insights** e **Chat**.

## Requisitos

- Node.js 18+ e npm.
- Conta no Firebase com Firestore habilitado.
- Chave da Gemini Developer API (project from Google AI Studio).
- Dispositivo físico ou emulador com suporte a câmera e notificações (alertas só funcionam em device real).

## Como configurar

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Crie um arquivo `.env` na raiz com as variáveis públicas usadas pelo Expo:

   ```bash
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=...

   EXPO_PUBLIC_GEMINI_API_KEY=...
   ```

   > As variáveis `EXPO_PUBLIC_*` ficam acessíveis tanto no app quanto no bundle web produzido pelo Expo.

3. Configure o Firebase:

   - Crie um projeto, habilite o Firestore (modo de produção) e adicione um app Web para obter as credenciais acima.
   - Ajuste as regras do Firestore conforme a política de acesso desejada (ex.: exigir autenticação).

4. Ajuste os alertas de gastos (opcional):

   - Edite os limites por categoria em `hooks/useSpendingAlerts.ts`.
   - Lembre-se de solicitar permissões de notificações em um dispositivo físico para testar os alertas.

5. Inicie o app:

   ```bash
   npm run start
   ```

   - Use `a`, `i` ou `w` na CLI do Expo para abrir em Android, iOS ou Web.

## Estrutura relevante

- `app/(tabs)/index.tsx`: tela de captura e processamento de cupons (`analyzeReceiptImage` + `saveReceipt`).
- `app/(tabs)/explore.tsx`: dashboard com métricas, gráfico e geração de insights (`generateFinancialInsights`).
- `app/(tabs)/chat.tsx`: chat financeiro integrado ao Gemini (`chatWithFinancialCoach`).
- `components/*`: cartões, gráficos e componentes de layout tematizados.
- `hooks/useReceipts.ts`, `hooks/useInsights.ts`, `hooks/useSpendingAlerts.ts`: estado derivado, IA e notificações.
- `lib/firebase.ts`: inicialização do Firebase App e export do Firestore.
- `services/firebaseAiLogic.ts`: client HTTP que chama a Gemini Developer API.
- `services/receipts.ts`: persistência e assinatura em tempo real no Firestore.
- `types/*`: contratos TypeScript usados pelo app.

## Fluxo de ponta a ponta

1. **Scanner** usa `expo-image-picker` para obter a imagem e `expo-file-system` para gerar o Base64.
2. A função `analyzeReceiptImage` envia a imagem ao modelo `gemini-2.0-flash` pedindo um JSON estrito com os campos relevantes.
3. O recibo é salvo em `receipts` no Firestore; `useReceipts` mantém a lista em tempo real e `useSpendingAlerts` dispara notificações quando metas são rompidas.
4. Em **Insights**, os recibos são agregados para métricas e gráfico; ao tocar em “Gerar insights” chamamos `generateFinancialInsights`, que retorna um resumo e cards de recomendação.
5. A aba **Chat** monta o histórico (até 10 recibos recentes) e envia a conversa para `chatWithFinancialCoach`, renderizando a resposta em tempo real.

## Etapas de desenvolvimento

- Planejamento da arquitetura: definição das três abas principais e hooks compartilhados (`useReceipts`, `useInsights`, `useSpendingAlerts`).
- Implementação da captura de cupons e persistência no Firestore, com testes manuais no Expo Go.
- Criação dos serviços de IA (`firebaseAiLogic.ts`) para parsing de imagem, geração de insights e chat.
- Adição das features extras: gráfico mensal (`components/spending-chart.tsx`), notificações locais e chatbot.
- Refinos de UX e temas, incluindo feedback visual durante o processamento e tratamento de erros da Gemini (limites 429).
- Documentação e organização do README + relatório técnico em `docs/relatorio-tecnico.md`.

## Uso de Firebase AI Logic e Gemini 2.5 Flash

- O projeto prepara três agentes no Firebase AI Logic (`constants/firebaseAiAgents.ts`) correspondentes a parsing de recibo, coach financeiro e chatbot.
- A camada de serviço (`services/firebaseAiLogic.ts`) hoje consome a **Gemini Developer API** diretamente, utilizando o modelo `gemini-2.0-flash`. A migração para o endpoint oficial do Firebase AI Logic segue a documentação:<br/>
  `https://firebase.google.com/docs/ai-logic/analyze-images?api=dev` e `https://firebase.google.com/docs/ai-logic/chat?api=dev`.
- Para usar AI Logic, substitua `callGemini` por chamadas autenticadas (`https://firebase.googleapis.com/v1beta/projects/<PROJECT>/locations/<REGION>/agents/<AGENT_ID>:predict`) utilizando os `Agent IDs` definidos no console. O tratamento de erros (incluindo `429`) permanece válido.
- Durante o desenvolvimento, prompts foram ajustados para garantir JSON estrito, respeitar categorias e produzir respostas em português.

### Exemplos de prompts e respostas

- **Extração de recibo** (system): “Você é um parser de cupons fiscais brasileiros... Retorne apenas JSON...”  
  **Resposta**: `{"merchantName":"Padaria Central","category":"alimentacao","totalAmount":34.5,"currency":"BRL","purchaseDate":"2024-11-20","purchaseTime":"08:43"}`
- **Insights financeiros**: `Aqui estão as despesas para análise [...]`  
  **Resposta** (resumo): “Suas despesas em alimentação cresceram 12% em relação ao mês anterior. Considere renegociar planos de streaming.”
- **Chatbot**: `Últimas despesas disponíveis: [...]` + pergunta do usuário.  
  **Resposta**: “Você gastou R$ 820,00 em alimentação neste mês, 15% acima da meta. Tente substituir refeições fora por preparo em casa ao menos duas vezes por semana.”

## Scripts e verificações

- `npm run start`: inicia o servidor de desenvolvimento do Expo.
- `npm run lint`: executa o `expo lint` para verificar o código.
- `npm run reset-project`: script utilitário (opcional) que restaura a estrutura padrão do Expo Router.
