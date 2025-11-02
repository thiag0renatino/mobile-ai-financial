import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { Receipt } from '@/types/receipt';

type Props = {
  receipt: Receipt;
};

const formatCurrency = (value: number, currency = 'BRL') =>
  Number.isFinite(value)
    ? new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency,
      }).format(value)
    : '-';

export const ReceiptCard = memo<Props>(({ receipt }) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="defaultSemiBold">{receipt.merchantName || 'Estabelecimento'}</ThemedText>
        <ThemedText style={styles.total}>
          {formatCurrency(receipt.totalAmount, receipt.currency)}
        </ThemedText>
      </View>

      <View style={styles.row}>
        <ThemedText style={styles.label}>Categoria</ThemedText>
        <ThemedText>{receipt.category}</ThemedText>
      </View>

      <View style={styles.row}>
        <ThemedText style={styles.label}>Data</ThemedText>
        <ThemedText>
          {receipt.purchaseDate} {receipt.purchaseTime}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  total: {
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  label: {
    opacity: 0.7,
  },
});
