import { useEffect, useState } from 'react';

import type { Receipt } from '@/types/receipt';
import { subscribeToReceipts } from '@/services/receipts';

export const useReceipts = () => {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToReceipts((data) => {
      setReceipts(data);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return {
    receipts,
    isLoading,
    error,
    setError,
  };
};
