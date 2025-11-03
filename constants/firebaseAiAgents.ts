// Substitua os valores abaixo pelos agent IDs obtidos no console do Firebase AI Logic.
// Formato esperado: projects/<PROJECT_ID>/locations/<REGION>/agents/<AGENT_UUID>

export const FIREBASE_AI_AGENTS = {
  receipt: 'projects/<PROJECT_ID>/locations/<REGION>/agents/<RECEIPT_AGENT_UUID>',
  insights: 'projects/<PROJECT_ID>/locations/<REGION>/agents/<INSIGHTS_AGENT_UUID>',
  chat: 'projects/<PROJECT_ID>/locations/<REGION>/agents/<CHAT_AGENT_UUID>',
} as const;

export type FirebaseAiAgentKey = keyof typeof FIREBASE_AI_AGENTS;
