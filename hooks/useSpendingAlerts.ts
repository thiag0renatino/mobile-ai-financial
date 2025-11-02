import { useEffect, useRef } from 'react';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import type { Receipt } from '@/types/receipt';

const categoryThresholds: Record<string, number> = {
  alimentacao: 800,
  transporte: 400,
  lazer: 600,
  saude: 700,
  educacao: 900,
  moradia: 1200,
  outros: 500,
};

const requestNotificationsPermission = async () => {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return true;
  }

  const result = await Notifications.requestPermissionsAsync();
  return result.granted || result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
};

export const useSpendingAlerts = (receipts: Receipt[]) => {
  const triggeredCategoriesRef = useRef<Record<string, string>>({});

  useEffect(() => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
  }, []);

  useEffect(() => {
    if (!Device.isDevice) {
      return;
    }

    void requestNotificationsPermission();
  }, []);

  useEffect(() => {
    if (!Device.isDevice) {
      return;
    }

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${now.getMonth()}`;

    const monthlyTotals = receipts.reduce<Record<string, number>>((acc, receipt) => {
      if (!receipt.purchaseDate) {
        return acc;
      }

      const parsed = new Date(receipt.purchaseDate);
      if (Number.isNaN(parsed.getTime())) {
        return acc;
      }

      if (parsed.getFullYear() !== now.getFullYear() || parsed.getMonth() !== now.getMonth()) {
        return acc;
      }

      acc[receipt.category] = (acc[receipt.category] ?? 0) + (receipt.totalAmount ?? 0);
      return acc;
    }, {});

    Object.entries(monthlyTotals).forEach(([category, total]) => {
      const threshold = categoryThresholds[category] ?? categoryThresholds.outros;
      const triggerKey = `${category}-${monthKey}`;

      if (total >= threshold && triggeredCategoriesRef.current[triggerKey] !== monthKey) {
        triggeredCategoriesRef.current[triggerKey] = monthKey;

        void Notifications.scheduleNotificationAsync({
          content: {
            title: 'Alerta de gastos',
            body: `Você já gastou ${total.toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            })} em ${category} neste mês.`,
            data: { category, total, threshold },
          },
          trigger: null,
        });
      }
    });
  }, [receipts]);
};
