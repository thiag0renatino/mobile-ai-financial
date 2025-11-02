import type { DocumentData, QueryDocumentSnapshot, QuerySnapshot } from 'firebase/firestore';
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';

import { db } from '@/lib/firebase';
import type { Receipt } from '@/types/receipt';

const RECEIPTS_COLLECTION = 'receipts';

export const receiptsCollection = collection(db, RECEIPTS_COLLECTION);

type SaveReceiptInput = Omit<Receipt, 'id' | 'createdAt'> & {
  createdAt?: Date;
};

export const saveReceipt = async (payload: SaveReceiptInput) => {
  const document = {
    ...payload,
    totalAmount: Number(payload.totalAmount),
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(receiptsCollection, document);
  return docRef.id;
};

export const subscribeToReceipts = (callback: (receipts: Receipt[]) => void) => {
  const q = query(receiptsCollection, orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snapshot: QuerySnapshot<DocumentData>) => {
    const data = snapshot.docs.map((doc: QueryDocumentSnapshot<DocumentData>) => {
      const raw = doc.data();
      return {
        id: doc.id,
        merchantName: raw.merchantName ?? '',
        category: raw.category ?? 'outros',
        totalAmount: Number(raw.totalAmount ?? 0),
        currency: raw.currency ?? 'BRL',
        purchaseDate: raw.purchaseDate ?? '',
        purchaseTime: raw.purchaseTime,
        createdAt: raw.createdAt,
        imageUri: raw.imageUri,
        rawExtraction: raw.rawExtraction,
      } satisfies Receipt;
    });

    callback(data);
  });
};
