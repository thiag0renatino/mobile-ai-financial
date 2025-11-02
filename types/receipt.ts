import { Timestamp } from 'firebase/firestore';

export type ReceiptCategory =
  | 'alimentacao'
  | 'transporte'
  | 'lazer'
  | 'saude'
  | 'educacao'
  | 'moradia'
  | 'outros';

export type Receipt = {
  id?: string;
  merchantName: string;
  category: ReceiptCategory;
  totalAmount: number;
  currency?: string;
  purchaseDate: string;
  purchaseTime?: string;
  createdAt?: Timestamp;
  imageUri?: string;
  rawExtraction?: unknown;
};

export type ReceiptInsight = {
  title: string;
  detail: string;
  impact?: 'positive' | 'negative' | 'neutral';
};

export type InsightResponse = {
  summary: string;
  insights: ReceiptInsight[];
};
