import type { ChatMessage } from '@/types/chat';
import type { InsightResponse, Receipt } from '@/types/receipt';

export class GeminiApiError extends Error {
  status: number;
  details?: string;

  constructor(message: string, status: number, details?: string) {
    super(message);
    this.name = 'GeminiApiError';
    this.status = status;
    this.details = details;
  }
}

type GeminiPart =
  | { text: string }
  | {
      inlineData: {
        mimeType: string;
        data: string;
      };
    };

type GeminiContent = {
  role: 'user' | 'model' | 'system';
  parts: GeminiPart[];
};

type GeminiCandidate = {
  content?: {
    parts?: Array<{
      text?: string;
    }>;
  };
};

type GeminiResponse = {
  candidates?: GeminiCandidate[];
};

type GenerateContentPayload = {
  contents: GeminiContent[];
  systemInstruction?: GeminiContent;
  generationConfig?: {
    responseMimeType?: string;
    temperature?: number;
    topK?: number;
    topP?: number;
  };
};

const GEMINI_API_ROOT = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_MODEL = 'gemini-2.0-flash';

const ensureApiKey = (): string => {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Configure EXPO_PUBLIC_GEMINI_API_KEY no seu .env para utilizar a API Gemini Developer.',
    );
  }
  return apiKey;
};

const callGemini = async (payload: GenerateContentPayload): Promise<GeminiResponse> => {
  const url = `${GEMINI_API_ROOT}/models/${GEMINI_MODEL}:generateContent?key=${ensureApiKey()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    if (response.status === 429) {
      throw new GeminiApiError(
        'Limite de requisições da API Gemini atingido. Aguarde alguns instantes e tente novamente.',
        response.status,
        errorBody.slice(0, 500),
      );
    }

    throw new GeminiApiError(
      `A chamada à API Gemini falhou (${response.status}). Consulte os logs para mais detalhes.`,
      response.status,
      errorBody.slice(0, 500),
    );
  }

  return (await response.json()) as GeminiResponse;
};

const extractText = (result: GeminiResponse): string => {
  const candidate = result.candidates?.[0];
  const parts = candidate?.content?.parts ?? [];

  const text = parts
    .map((part) => part.text ?? '')
    .filter(Boolean)
    .join('\n')
    .trim();

  if (!text) {
    throw new Error('A API Gemini não retornou texto na primeira candidata.');
  }

  return text;
};

const parseJson = <T>(raw: string): T => {
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    throw new Error(
      `Não foi possível converter a resposta do Gemini em JSON: ${String(error)}. Retorno recebido: ${raw}`,
    );
  }
};

const buildSystemInstruction = (text: string): GeminiContent => ({
  role: 'system',
  parts: [{ text }],
});

const mapChatRole = (role: ChatMessage['role']): GeminiContent['role'] =>
  role === 'assistant' ? 'model' : 'user';

const receiptCategories: Receipt['category'][] = [
  'alimentacao',
  'transporte',
  'lazer',
  'saude',
  'educacao',
  'moradia',
  'outros',
];

type ReceiptExtraction = {
  merchantName?: string;
  category?: Receipt['category'];
  totalAmount?: number | string;
  currency?: string;
  purchaseDate?: string;
  purchaseTime?: string;
  notes?: string;
  [key: string]: unknown;
};

export const analyzeReceiptImage = async (params: {
  base64: string;
  mimeType?: string;
}): Promise<Omit<Receipt, 'id' | 'createdAt'>> => {
  const { base64, mimeType = 'image/jpeg' } = params;

  const systemInstruction = buildSystemInstruction(
    [
      'Você é um parser de cupons fiscais brasileiros.',
      'Retorne apenas JSON com os campos: merchantName (string), category (entre as categorias permitidas), totalAmount (number), currency (string), purchaseDate (ISO 8601), purchaseTime (HH:mm) e notes (string opcional).',
      `Categorias permitidas: ${receiptCategories.join(', ')}.`,
      'Use ponto como separador decimal e defina BRL quando a moeda não estiver presente.',
    ].join('\n'),
  );

  const response = await callGemini({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: 'Analise a imagem anexada e retorne exclusivamente o JSON solicitado.',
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
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const extraction = parseJson<ReceiptExtraction>(extractText(response));

  return {
    merchantName: extraction.merchantName ?? '',
    category: (extraction.category ?? 'outros') as Receipt['category'],
    totalAmount: Number(extraction.totalAmount ?? 0),
    currency: extraction.currency ?? 'BRL',
    purchaseDate: extraction.purchaseDate ?? '',
    purchaseTime: extraction.purchaseTime ?? '',
    rawExtraction: extraction,
  };
};

export const generateFinancialInsights = async (params: {
  receipts: Receipt[];
}): Promise<InsightResponse> => {
  const { receipts } = params;

  const systemInstruction = buildSystemInstruction(
    [
      'Você é um consultor financeiro que responde em português brasileiro.',
      'Produza um resumo (summary) e até quatro insights (insights) com campos title, detail e impact (positive | negative | neutral).',
      'Responda apenas com JSON válido.',
    ].join('\n'),
  );

  const response = await callGemini({
    systemInstruction,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Aqui estão as despesas para análise:\n${JSON.stringify(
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
            )}`,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  return parseJson<InsightResponse>(extractText(response));
};

export const chatWithFinancialCoach = async (params: {
  messages: Array<Pick<ChatMessage, 'role' | 'content'>>;
  receipts?: Receipt[];
}): Promise<string> => {
  const { messages, receipts = [] } = params;

  const latestReceipts = receipts.slice(0, 10).map((receipt) => ({
    merchantName: receipt.merchantName,
    category: receipt.category,
    totalAmount: receipt.totalAmount,
    purchaseDate: receipt.purchaseDate,
    purchaseTime: receipt.purchaseTime,
  }));

  const systemInstruction = buildSystemInstruction(
    [
      'Você é um assistente financeiro amigável que responde em português brasileiro.',
      'Utilize os dados de despesas fornecidos para personalizar recomendações.',
      `Últimas despesas disponíveis: ${JSON.stringify(latestReceipts)}`,
    ].join('\n'),
  );

  const conversation: GeminiContent[] = [
    ...messages.map<GeminiContent>((message) => ({
      role: mapChatRole(message.role),
      parts: [{ text: message.content }],
    })),
  ];

  const response = await callGemini({
    systemInstruction,
    contents: conversation,
    generationConfig: {
      responseMimeType: 'text/plain',
    },
  });

  return extractText(response);
};
