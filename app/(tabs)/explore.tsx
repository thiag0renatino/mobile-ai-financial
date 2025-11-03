import { useMemo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InsightCard } from '@/components/insight-card';
import { ReceiptCard } from '@/components/receipt-card';
import { SpendingChart } from '@/components/spending-chart';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useInsights } from '@/hooks/useInsights';
import { useReceipts } from '@/hooks/useReceipts';

export default function InsightsScreen() {
  const { receipts, isLoading: isLoadingReceipts } = useReceipts();
  const { insights, isLoading: isLoadingInsights, error, generate, setError } = useInsights();

  const totals = useMemo(() => {
    const totalAmount = receipts.reduce((sum, receipt) => sum + (receipt.totalAmount ?? 0), 0);
    return {
      totalAmount,
    };
  }, [receipts]);

  const currentMonthCategoryTotals = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();

    const accumulator = receipts.reduce<Record<string, number>>((acc, receipt) => {
      if (!receipt.purchaseDate) {
        return acc;
      }
      const parsed = new Date(receipt.purchaseDate);
      if (Number.isNaN(parsed.getTime())) {
        return acc;
      }
      if (parsed.getMonth() !== month || parsed.getFullYear() !== year) {
        return acc;
      }

      acc[receipt.category] = (acc[receipt.category] ?? 0) + (receipt.totalAmount ?? 0);
      return acc;
    }, {});

    return Object.entries(accumulator).map(([label, total]) => ({
      label,
      total,
    }));
  }, [receipts]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <ThemedText type="title">Insights financeiros</ThemedText>
          <ThemedText>
            O Gemini 2.5 Flash analisa seus cupons armazenados no Firestore para gerar recomendações
            personalizadas.
          </ThemedText>
        </View>

        <View style={styles.metrics}>
          <MetricCard label="Total gasto" value={totals.totalAmount} />
          <MetricCard label="Cupons processados" value={receipts.length} format="integer" />
        </View>

        <View style={styles.chartSection}>
          <ThemedText type="subtitle">Gastos do mês por categoria</ThemedText>
          <ThemedText style={styles.chartHint}>
            Dados referentes às despesas registradas no mês corrente.
          </ThemedText>
          <SpendingChart data={currentMonthCategoryTotals} />
        </View>

        <Pressable
          style={({ pressed }) => [styles.generateButton, pressed && styles.generateButtonPressed]}
          onPress={() => {
            setError(null);
            void generate(receipts);
          }}
        >
          <ThemedText style={styles.generateButtonText}>
            {isLoadingInsights ? 'Gerando insights...' : 'Gerar insights personalizados'}
          </ThemedText>
        </Pressable>

        {error && (
          <View style={styles.errorCard}>
            <ThemedText>{error}</ThemedText>
          </View>
        )}

        {isLoadingInsights && <ActivityIndicator style={{ marginVertical: 12 }} />}

        {insights && (
          <View style={styles.insightsSection}>
            <ThemedText type="subtitle">Resumo</ThemedText>
            <ThemedText>{insights.summary}</ThemedText>

            <View style={{ marginTop: 16 }}>
              {insights.insights.map((insight) => (
                <InsightCard key={insight.title} insight={insight} />
              ))}
            </View>
          </View>
        )}

        <View style={styles.historySection}>
          <ThemedText type="subtitle">Histórico bruto</ThemedText>
          {isLoadingReceipts ? (
            <ActivityIndicator style={{ marginTop: 12 }} />
          ) : (
            receipts.map((receipt) => <ReceiptCard key={receipt.id} receipt={receipt} />)
          )}
        </View>
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const MetricCard = ({
  label,
  value,
  format = 'currency',
}: {
  label: string;
  value: number;
  format?: 'currency' | 'integer';
}) => {
  const formatted =
    format === 'currency'
      ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
      : new Intl.NumberFormat('pt-BR').format(value);

  return (
    <View style={styles.metricCard}>
      <ThemedText style={styles.metricLabel}>{label}</ThemedText>
      <ThemedText type="defaultSemiBold" style={styles.metricValue}>
        {formatted}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 20,
  },
  header: {
    gap: 8,
  },
  metrics: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  chartSection: {
    gap: 6,
    marginTop: 8,
  },
  chartHint: {
    opacity: 0.7,
    fontSize: 12,
  },
  metricCard: {
    flexBasis: '48%',
    backgroundColor: 'rgba(0,0,0,0.04)',
    padding: 16,
    borderRadius: 12,
  },
  metricLabel: {
    opacity: 0.8,
  },
  metricValue: {
    fontSize: 20,
    marginTop: 4,
  },
  generateButton: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: '#4F46E5',
  },
  generateButtonPressed: {
    opacity: 0.85,
  },
  generateButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  errorCard: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(174,32,18,0.12)',
  },
  insightsSection: {
    gap: 12,
  },
  historySection: {
    marginTop: 24,
    gap: 12,
  },
});
