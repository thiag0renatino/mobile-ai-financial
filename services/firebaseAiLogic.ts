import type { ChatMessage } from '@/types/chat';
import type { Receipt, InsightResponse } from '@/types/receipt';

type LogicPredictResponse = {
  predictions?: Array<{
    content?: Array<{
      role?: string;
      parts?: Array<{
        text?: string;
        functionCall?: { name: string; args: unknown };
      }>;
      text?: string;
    }>;
    structuredOutput?: unknown;
    text?: string;
    output?: string;
  }>;
  output?: {
    text?: string;
    structured?: unknown;
  };
};

type LogicCallOptions = {
  agentId: string;
  contents: Array<{
    role: 'user' | 'system' | 'assistant';
    parts: Array<
      | {
          text: string;
        }
      | {
          inlineData: {
            mimeType: string;
            data: string;
          };
        }
    >;
  }>;
  responseSchemaDescription?: string;
};

const RECEIPT_AGENT_ID_FALLBACK = 'projects/<PROJECT_ID>/locations/<REGION>/agents/<RECEIPT_AGENT_UUID>';
const INSIGHTS_AGENT_ID_FALLBACK = 'projects/<PROJECT_ID>/locations/<REGION>/agents/<INSIGHTS_AGENT_UUID>';
const CHAT_AGENT_ID_FALLBACK = 'projects/<PROJECT_ID>/locations/<REGION>/agents/<CHAT_AGENT_UUID>';

const getRuntimeConfig = () => {
  const baseUrl = process.env.EXPO_PUBLIC_FIREBASE_AI_LOGIC_BASE_URL;
  const apiKey =
    process.env.EXPO_PUBLIC_FIREBASE_AI_LOGIC_API_KEY ?? process.env.EXPO_PUBLIC_FIREBASE_API_KEY;

  if (!baseUrl) {
    throw new Error(
      'Missing EXPO_PUBLIC_FIREBASE_AI_LOGIC_BASE_URL. It should follow o formato https://firebaselogic.googleapis.com/v1beta/projects/<project-id>/locations/<region>.',
    );
  }

  if (!apiKey) {
    throw new Error(
      'Missing EXPO_PUBLIC_FIREBASE_AI_LOGIC_API_KEY (ou EXPO_PUBLIC_FIREBASE_API_KEY como fallback).',
    );
  }

  return { baseUrl, apiKey };
};

const resolveAgentId = (envValue: string | undefined, fallback: string, variableHint: string) => {
  if (envValue) {
    return envValue;
  }

  if (
    fallback.includes('<PROJECT_ID>') ||
    fallback.includes('<REGION>') ||
    fallback.includes('<RECEIPT_AGENT_UUID>') ||
    fallback.includes('<INSIGHTS_AGENT_UUID>') ||
    fallback.includes('<CHAT_AGENT_UUID>')
  ) {
    throw new Error(
      `Configure o identificador do agente ${variableHint} substituindo o valor em services/firebaseAiLogic.ts ou defina a variável de ambiente correspondente.`,
    );
  }

  return fallback;
};

const extractTextFromResponse = (response: LogicPredictResponse): string => {
  const prediction = response.predictions?.[0];
  if (!prediction) {
    return response.output?.text ?? '';
  }

  if (prediction.text) {
    return prediction.text;
  }

  if (prediction.content?.length) {
    return prediction.content
      .flatMap((item) => {
        if (item.text) {
          return item.text;
        }

        if (item.parts?.length) {
          return item.parts
            .map((part) => {
              if (part.text) {
                return part.text;
              }
              if (part.functionCall) {
                return JSON.stringify(part.functionCall.args);
              }
              return '';
            })
            .join('\n');
        }

        return '';
      })
      .join('\n');
  }

  if (prediction.output) {
    return prediction.output;
  }

  return response.output?.text ?? '';
};

const parseJsonFromText = <T>(text: string): T => {
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');

    if (start !== -1 && end !== -1) {
      const jsonSnippet = text.slice(start, end + 1);
      return JSON.parse(jsonSnippet) as T;
    }

    return JSON.parse(text) as T;
  } catch (error) {
    throw new Error(`Unable to parse AI Logic response: ${String(error)}. Raw response: ${text}`);
  }
};

const callFirebaseLogic = async ({
  agentId,
  contents,
  responseSchemaDescription,
}: LogicCallOptions): Promise<LogicPredictResponse> => {
  const { baseUrl, apiKey } = getRuntimeConfig();
  const url = `${baseUrl}/agents/${agentId}:predict`;
  const body: Record<string, unknown> = {
    contents,
    responseModalities: ['TEXT'],
  };

  if (responseSchemaDescription) {
    body.responseFormat = {
      modelStructured: {
        description: responseSchemaDescription,
      },
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Firebase AI Logic call failed with status ${response.status}: ${errorBody.slice(0, 1000)}`,
    );
  }

  return (await response.json()) as LogicPredictResponse;
};

export const analyzeReceiptImage = async (params: {
  base64: string;
  mimeType?: string;
  agentId?: string;
}): Promise<Omit<Receipt, 'id' | 'createdAt'>> => {
  const { base64, mimeType = 'image/jpeg', agentId } = params;
  const receiptAgentId = resolveAgentId(
    agentId ?? process.env.EXPO_PUBLIC_FIREBASE_AI_LOGIC_RECEIPT_AGENT_ID,
    RECEIPT_AGENT_ID_FALLBACK,
    'de extração de cupons (EXPO_PUBLIC_FIREBASE_AI_LOGIC_RECEIPT_AGENT_ID)',
  );

  const response = await callFirebaseLogic({
    agentId: receiptAgentId,
    responseSchemaDescription:
      'JSON com os campos: merchantName (string), category (string), totalAmount (number), currency (string), purchaseDate (ISO 8601), purchaseTime (HH:mm), notes (string opcional).',
    contents: [
      {
        role: 'system',
        parts: [
          {
            text: [
              'Você é um assistente que extrai dados estruturados de cupons fiscais brasileiros.',
              'Retorne sempre um JSON válido com os campos solicitados.',
              'Se não encontrar algum dado, utilize null ou string vazia conforme apropriado.',
            ].join('\n'),
          },
        ],
      },
      {
        role: 'user',
        parts: [
          {
            text: [
              'Analise a imagem do cupom.',
              'Identifique o nome do estabelecimento, data, horário, total da compra e categorize a despesa (alimentacao, transporte, lazer, saude, educacao, moradia ou outros).',
              'Retorne valores numéricos usando ponto para separador decimal.',
            ].join('\n'),
          },
          {
            inlineData: {
              mimeType,
              data: base64,
            },
          },
        ],
      },
    ],
  });

  const rawText = extractTextFromResponse(response);
  const json = parseJsonFromText<Omit<Receipt, 'id'>>(rawText);

  return {
    merchantName: json.merchantName ?? '',
    category: (json.category ?? 'outros') as Receipt['category'],
    totalAmount: Number(json.totalAmount ?? 0),
    currency: json.currency ?? 'BRL',
    purchaseDate: json.purchaseDate ?? '',
    purchaseTime: json.purchaseTime ?? '',
    rawExtraction: json,
  };
};

export const generateFinancialInsights = async (params: {
  receipts: Receipt[];
  agentId?: string;
}): Promise<InsightResponse> => {
  const { receipts, agentId } = params;
  const insightsAgentId = resolveAgentId(
    agentId ?? process.env.EXPO_PUBLIC_FIREBASE_AI_LOGIC_INSIGHTS_AGENT_ID,
    INSIGHTS_AGENT_ID_FALLBACK,
    'de insights (EXPO_PUBLIC_FIREBASE_AI_LOGIC_INSIGHTS_AGENT_ID)',
  );

  const response = await callFirebaseLogic({
    agentId: insightsAgentId,
    responseSchemaDescription:
      'JSON com os campos: summary (string) e insights (array de objetos com title, detail e impact opcional).',
    contents: [
      {
        role: 'system',
        parts: [
          {
            text: [
              'Você é um consultor financeiro pessoal.',
              'Analise o histórico de despesas do usuário e gere insights claros e acionáveis.',
              'Use linguagem natural em português brasileiro.',
              'Classifique o impacto de cada insight como positive, negative ou neutral.',
            ].join('\n'),
          },
        ],
      },
      {
        role: 'user',
        parts: [
          {
            text: `Aqui estão as despesas do usuário em JSON:\n\n${JSON.stringify(
              receipts.map(
                ({ id, merchantName, category, totalAmount, purchaseDate, purchaseTime }) => ({
                  id,
                  merchantName,
                  category,
                  totalAmount,
                  purchaseDate,
                  purchaseTime,
                }),
              ),
            )}\n\nGere até 4 insights e um resumo.`,
          },
        ],
      },
    ],
  });

  const rawText = extractTextFromResponse(response);
  return parseJsonFromText<InsightResponse>(rawText);
};

export const chatWithFinancialCoach = async (params: {
  messages: Array<Pick<ChatMessage, 'role' | 'content'>>;
  receipts?: Receipt[];
  agentId?: string;
}): Promise<string> => {
  const { messages, receipts = [], agentId } = params;
  const chatAgentId = resolveAgentId(
    agentId ?? process.env.EXPO_PUBLIC_FIREBASE_AI_LOGIC_CHAT_AGENT_ID,
    CHAT_AGENT_ID_FALLBACK,
    'do chatbot (EXPO_PUBLIC_FIREBASE_AI_LOGIC_CHAT_AGENT_ID)',
  );

  const latestReceipts = receipts.slice(0, 10).map((receipt) => ({
    merchantName: receipt.merchantName,
    category: receipt.category,
    totalAmount: receipt.totalAmount,
    purchaseDate: receipt.purchaseDate,
    purchaseTime: receipt.purchaseTime,
  }));

  const response = await callFirebaseLogic({
    agentId: chatAgentId,
    contents: [
      {
        role: 'system',
        parts: [
          {
            text: [
              'Você é um assistente financeiro que responde em português brasileiro.',
              'Personalize as recomendações usando os dados de despesas fornecidos.',
              'Seja amigável, direto e utilize listas quando adequado.',
              `Aqui estão as últimas despesas: ${JSON.stringify(latestReceipts)}`,
            ].join('\n'),
          },
        ],
      },
      ...messages.map((message) => ({
        role: message.role,
        parts: [
          {
            text: message.content,
          },
        ],
      })),
    ],
  });

  return extractTextFromResponse(response);
};
