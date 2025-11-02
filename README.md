# Mobile AI Financial

Aplicativo mobile (Expo + React Native) que digitaliza cupons fiscais, persiste os dados no Firebase Firestore e utiliza **Firebase AI Logic com o modelo Gemini 2.5 Flash** para extrair informações e gerar insights financeiros personalizados em linguagem natural.

## Principais funcionalidades

- Captura de imagem de cupons fiscais pela câmera ou galeria.
- Extração automática de estabelecimento, categoria, valor total, data e hora via agente do Firebase AI Logic.
- Persistência dos dados estruturados em uma coleção `receipts` do Firestore.
- Geração de insights financeiros personalizados (ex.: tendências de gastos) por um segundo agente do Firebase AI Logic.
- Interface em duas abas: **Scanner** (captura/processamento) e **Insights** (painel com métricas + recomendações).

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
   ```

   > As variáveis `EXPO_PUBLIC_*` ficam disponíveis tanto no app quanto em builds web.

3. Configure o Firebase no console:

   - Crie um projeto Firebase e habilite o Firestore em modo de produção.
   - Adicione um app Web para obter as credenciais listadas acima.
   - Crie dois agentes no **Firebase AI Logic**:
     - **Receipt Parser**: configura prompts/etapas que retornem JSON estruturado com `merchantName`, `totalAmount`, `purchaseDate`, `purchaseTime`, `category`, `currency`.
     - **Financial Coach**: recebe o histórico de despesas em JSON e responde com `summary` e `insights[]`.
   - Publique os agentes e copie seus `agentId`s para as variáveis ambiente.

4. Rode o projeto:

   ```bash
   npx expo start
   ```

   Use os botões `c` / `a` / `i` conforme o dispositivo desejado (Expo Go, Android, iOS).

## Estrutura de pastas relevante

- `app/(tabs)/index.tsx`: tela de captura e processamento de cupons.
- `app/(tabs)/explore.tsx`: dashboard de insights.
- `lib/firebase.ts`: inicialização do Firebase App + Firestore.
- `services/firebaseAiLogic.ts`: clientes reutilizáveis para chamar agentes do Firebase AI Logic.
- `services/receipts.ts`: helpers de Firestore (persistência + subscription).
- `hooks/useReceipts.ts`, `hooks/useInsights.ts`: hooks que encapsulam o fluxo de dados.

## Fluxo de ponta a ponta

1. **Scanner** abre a câmera/galeria com `expo-image-picker`.
2. A imagem é convertida para Base64 (`expo-file-system`) e enviada ao agente Receipt Parser (`analyzeReceiptImage`).
3. A resposta JSON é validada e salva no Firestore (`saveReceipt`).
4. A aba **Insights** consome os dados com assinatura em tempo real (`useReceipts`) e, sob demanda, chama o agente Financial Coach (`generateFinancialInsights`) para devolver resumo + recomendações.

## Testes e próximos passos

- Execute `npm run lint` ou `tsc --noEmit` para validar o TypeScript.
- Ajuste as Regras do Firestore para o modelo de segurança desejado.
- Considere habilitar Firebase Authentication para multiusuários.
- Monte pipelines no Firebase AI Logic conforme necessidade (ex.: normalização de categorias, notificações).
