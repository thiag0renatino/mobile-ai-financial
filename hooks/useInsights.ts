import { useCallback, useState } from 'react';

import type { InsightResponse, Receipt } from '@/types/receipt';
import { GeminiApiError, generateFinancialInsights } from '@/services/firebaseAiLogic';

export const useInsights = () => {
  const [insights, setInsights] = useState<InsightResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (receipts: Receipt[]) => {
    if (!receipts.length) {
      setError('Nenhum dado de despesas encontrado. Capture um cupom primeiro.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await generateFinancialInsights({ receipts });
      setInsights(response);
    } catch (err) {
      console.error(err);
      if (err instanceof GeminiApiError && err.status === 429) {
        setError(err.message);
      } else {
        setError(
          'Não foi possível gerar os insights. Verifique sua configuração do Firebase AI Logic.',
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    insights,
    isLoading,
    error,
    setError,
    generate,
  };
};
