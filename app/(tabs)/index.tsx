import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ReceiptCard } from '@/components/receipt-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useReceipts } from '@/hooks/useReceipts';
import { useSpendingAlerts } from '@/hooks/useSpendingAlerts';
import { GeminiApiError, analyzeReceiptImage } from '@/services/firebaseAiLogic';
import { saveReceipt } from '@/services/receipts';

export default function ReceiptCaptureScreen() {
  const colorScheme = useColorScheme();
  const { receipts, isLoading: isLoadingReceipts } = useReceipts();
  useSpendingAlerts(receipts);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastImage, setLastImage] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePickImage = useCallback(async (from: 'camera' | 'library') => {
    setFeedback(null);
    const permissionMethod =
      from === 'camera'
        ? ImagePicker.requestCameraPermissionsAsync
        : ImagePicker.requestMediaLibraryPermissionsAsync;

    const permission = await permissionMethod();
    if (!permission.granted) {
      setFeedback('Permissão negada. Ajuste as configurações do dispositivo para continuar.');
      return;
    }

    const result =
      from === 'camera'
        ? await ImagePicker.launchCameraAsync({
            quality: 0.8,
            base64: false,
          })
        : await ImagePicker.launchImageLibraryAsync({
            quality: 0.8,
            base64: false,
          });

    if (result.canceled) {
      return;
    }

    const asset = result.assets?.[0];
    if (!asset?.uri) {
      setFeedback('Não foi possível carregar a imagem.');
      return;
    }

    setLastImage(asset.uri);
    setIsProcessing(true);

    try {
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const extraction = await analyzeReceiptImage({ base64 });
      await saveReceipt({
        ...extraction,
        imageUri: asset.uri,
      });

      setFeedback('Cupom processado com sucesso!');
    } catch (error) {
      console.error(error);
      if (error instanceof GeminiApiError && error.status === 429) {
        setFeedback(error.message);
      } else {
        setFeedback(
          'Ocorreu um erro ao processar o cupom. Verifique sua configuração Firebase AI Logic.',
        );
      }
    } finally {
      setIsProcessing(false);
    }
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <ThemedText type="title">Digitalize seus cupons</ThemedText>
          <ThemedText>
            Capture uma foto do cupom fiscal para extrair automaticamente os principais dados.
          </ThemedText>
        </View>

        <View style={styles.actions}>
          <ActionButton label="Abrir câmera" onPress={() => handlePickImage('camera')} />
          <ActionButton label="Escolher da galeria" onPress={() => handlePickImage('library')} />
        </View>

        {isProcessing && (
          <View style={styles.processing}>
            <ActivityIndicator />
            <ThemedText>Processando cupom com Gemini 2.5 Flash...</ThemedText>
          </View>
        )}

        {feedback && (
          <View style={styles.feedback}>
            <ThemedText>{feedback}</ThemedText>
          </View>
        )}

        {lastImage && (
          <Image
            source={{ uri: lastImage }}
            resizeMode="contain"
            style={[
              styles.preview,
              { borderColor: colorScheme === 'dark' ? '#fff' : '#000' },
            ]}
          />
        )}

        <View style={styles.sectionHeader}>
          <ThemedText type="subtitle">Últimos cupons</ThemedText>
        </View>

        {isLoadingReceipts ? (
          <ActivityIndicator />
        ) : (
          receipts.map((receipt) => <ReceiptCard key={receipt.id} receipt={receipt} />)
        )}
        </ScrollView>
      </ThemedView>
    </SafeAreaView>
  );
}

const ActionButton = ({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) => (
  <Pressable style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]} onPress={onPress}>
    <ThemedText style={styles.buttonText}>{label}</ThemedText>
  </Pressable>
);

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 32,
    gap: 16,
  },
  hero: {
    gap: 8,
    marginBottom: 8,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  button: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#1D8FCE',
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '600',
  },
  processing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  feedback: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(29,143,206,0.1)',
  },
  preview: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    borderWidth: 2,
  },
  sectionHeader: {
    marginTop: 12,
  },
});
