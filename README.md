# Mobile AI Financial

Aplicativo mobile (Expo + React Native) que digitaliza cupons fiscais, persiste os dados no Firebase Firestore e utiliza **Firebase AI Logic com o modelo Gemini 2.5 Flash** para extrair informações e gerar insights financeiros personalizados em linguagem natural.

## Principais funcionalidades

- Captura de imagem de cupons fiscais pela câmera ou galeria.
- Extração automática de estabelecimento, categoria, valor total, data e hora via agente do Firebase AI Logic.
- Persistência dos dados estruturados em uma coleção `receipts` do Firestore.
- Geração de insights financeiros personalizados (ex.: tendências de gastos) por um agente de IA.
- Painel com gráficos de gastos mensais por categoria e resumo das despesas.
- Alertas locais de gastos quando um limite mensal por categoria é ultrapassado.
- Chatbot financeiro integrado (Gemini 2.5 Flash) para tirar dúvidas em linguagem natural.
- Interface organizada em três abas: **Scanner**, **Insights** e **Chat**.

## Configuração

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Crie um arquivo `.env` (ou configure variáveis de ambiente no EAS) com as chaves abaixo:

   ```bash
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=... # opcional

   EXPO_PUBLIC_FIREBASE_AI_LOGIC_BASE_URL=https://firebaselogic.googleapis.com/v1beta/projects/<PROJECT_ID>/locations/<REGION>
   EXPO_PUBLIC_FIREBASE_AI_LOGIC_API_KEY=... # ou reutilize a API key web do Firebase
   EXPO_PUBLIC_FIREBASE_AI_LOGIC_RECEIPT_AGENT_ID=<agentId responsável pela extração>
   EXPO_PUBLIC_FIREBASE_AI_LOGIC_INSIGHTS_AGENT_ID=<agentId responsável pelos insights>
   EXPO_PUBLIC_FIREBASE_AI_LOGIC_CHAT_AGENT_ID=<agentId responsável pelo chatbot financeiro>
   ```

   > As variáveis `EXPO_PUBLIC_*` ficam disponíveis tanto no app quanto em builds web.

   Se preferir manter os IDs diretamente no código, substitua os valores placeholder definidos em `services/firebaseAiLogic.ts` (`RECEIPT_AGENT_ID_FALLBACK`, `INSIGHTS_AGENT_ID_FALLBACK`, `CHAT_AGENT_ID_FALLBACK`).

3. Configure o Firebase no console:

   - Crie um projeto Firebase e habilite o Firestore em modo de produção.
   - Adicione um app Web para obter as credenciais listadas acima.
   - Crie três agentes no **Firebase AI Logic**:
     - **Receipt Parser**: configura prompts/etapas que retornem JSON estruturado com `merchantName`, `totalAmount`, `purchaseDate`, `purchaseTime`, `category`, `currency`.
     - **Financial Coach**: recebe o histórico de despesas em JSON e responde com `summary` e `insights[]`.
     - **Financial Chatbot**: opera no modo chat, respondendo perguntas abertas com contexto das principais despesas.
   - Publique os agentes e copie seus `agentId`s para as variáveis ambiente correspondentes.
   - Ajuste as regras do Firestore para proteger os dados (ex.: exigir autenticação).

4. Configure notificações locais:

   - Em dispositivos físicos, aceite as permissões ao abrir a aba **Scanner** (onde os alertas são ativados).
   - Para emuladores Android, verifique se o Google Play Services está atualizado; no iOS Simulator, notificações locais funcionam a partir do iOS 13.

5. Rode o projeto:

   ```bash
   npx expo start
   ```

   Use os botões `c` / `a` / `i` conforme o dispositivo desejado (Expo Go, Android, iOS).

## Estrutura de pastas relevante

- `app/(tabs)/index.tsx`: tela de captura/extração de cupons.
- `app/(tabs)/explore.tsx`: dashboard de insights com gráfico de categorias.
- `app/(tabs)/chat.tsx`: chatbot financeiro em tempo real.
- `components/receipt-card.tsx`, `components/insight-card.tsx`, `components/spending-chart.tsx`: UI reutilizável.
- `hooks/useReceipts.ts`, `hooks/useInsights.ts`, `hooks/useSpendingAlerts.ts`: estado derivado, IA e alertas.
- `lib/firebase.ts`: inicialização do Firebase App + Firestore.
- `services/firebaseAiLogic.ts`, `services/receipts.ts`: integrações com AI Logic e Firestore.
- `types/*`: contratos TypeScript utilizados na aplicação.

## Fluxo de ponta a ponta

1. **Scanner** abre a câmera/galeria com `expo-image-picker`.
2. A imagem é convertida para Base64 (`expo-file-system`) e enviada ao agente Receipt Parser (`analyzeReceiptImage`).
3. A resposta JSON é validada e salva no Firestore (`saveReceipt`); `useSpendingAlerts` monitora o mês corrente e dispara notificações se limites forem excedidos.
4. A aba **Insights** consome os dados com assinatura em tempo real (`useReceipts`) e, sob demanda, chama o agente Financial Coach (`generateFinancialInsights`), exibindo métricas e o gráfico mensal.
5. A aba **Chat** envia o histórico da conversa + último extrato de despesas para o agente Financial Chatbot (`chatWithFinancialCoach`) e renderiza as respostas em linguagem natural.

## Testes e próximos passos

- Execute `npm run lint` ou `tsc --noEmit` para validar o TypeScript.
- Ajuste as Regras do Firestore e considere habilitar o Firebase Authentication para multiusuários.
- Adeque os limites de gastos (`hooks/useSpendingAlerts.ts`) ao perfil do público ou permita personalização in-app.
- Explore automações adicionais no Firebase AI Logic (ex.: categorização refinada, metas financeiras).
