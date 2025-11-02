import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import type { ReceiptInsight } from '@/types/receipt';

type Props = {
  insight: ReceiptInsight;
};

const impactColor: Record<Required<ReceiptInsight>['impact'], string> = {
  positive: '#0A9396',
  negative: '#AE2012',
  neutral: '#6C757D',
};

const ImpactBadge = ({ impact }: { impact?: ReceiptInsight['impact'] }) => {
  if (!impact) {
    return null;
  }

  return (
    <View style={[styles.badge, { backgroundColor: impactColor[impact] ?? impactColor.neutral }]}>
      <ThemedText style={styles.badgeText}>{impact}</ThemedText>
    </View>
  );
};

export const InsightCard = memo<Props>(({ insight }) => (
  <View style={styles.card}>
    <View style={styles.header}>
      <ThemedText type="defaultSemiBold">{insight.title}</ThemedText>
      <ImpactBadge impact={insight.impact} />
    </View>
    <ThemedText>{insight.detail}</ThemedText>
  </View>
));

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
