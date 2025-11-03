import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReceipts } from '@/hooks/useReceipts';
import { GeminiApiError, chatWithFinancialCoach } from '@/services/firebaseAiLogic';
import type { ChatMessage } from '@/types/chat';

const createMessage = (message: Pick<ChatMessage, 'role' | 'content'>): ChatMessage => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  createdAt: Date.now(),
  ...message,
});

export default function ChatScreen() {
  const { receipts } = useReceipts();
  const colorScheme = useColorScheme();
  const themeColors = Colors[colorScheme ?? 'light'];
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    createMessage({
      role: 'assistant',
      content:
        'Olá! Sou seu assistente financeiro. Envie uma pergunta sobre seus gastos ou peça sugestões para economizar.',
    }),
  ]);

  const conversation = useMemo(
    () =>
      [...messages]
        .sort((a, b) => a.createdAt - b.createdAt)
        .map(({ role, content }) => ({
          role,
          content,
        })),
    [messages],
  );

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) {
      return;
    }

    const userMessage = createMessage({
      role: 'user',
      content: trimmed,
    });

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);

    try {
      const reply = await chatWithFinancialCoach({
        messages: [...conversation, { role: 'user', content: trimmed }],
        receipts,
      });

      setMessages((prev) => [
        ...prev,
        createMessage({
          role: 'assistant',
          content: reply,
        }),
      ]);
    } catch (error) {
      console.error(error);
      const assistantReply =
        error instanceof GeminiApiError && error.status === 429
          ? 'Estamos recebendo muitas solicitações ao mesmo tempo. Aguarde um pouco e tente enviar sua pergunta novamente.'
          : 'Não consegui gerar uma resposta agora. Verifique sua configuração do Firebase AI Logic e tente novamente.';

      setMessages((prev) => [
        ...prev,
        createMessage({
          role: 'assistant',
          content: assistantReply,
        }),
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}>
        <ThemedView style={styles.container}>
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View
              style={[
                styles.messageBubble,
                item.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}>
              <ThemedText style={styles.messageAuthor}>
                {item.role === 'user' ? 'Você' : 'Assistente'}
              </ThemedText>
              <ThemedText>{item.content}</ThemedText>
            </View>
          )}
          contentContainerStyle={styles.listContent}
        />

        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Pergunte sobre seus gastos..."
            placeholderTextColor={
              colorScheme === 'dark' ? 'rgba(236, 237, 238, 0.6)' : 'rgba(17, 24, 28, 0.4)'
            }
            style={[
              styles.input,
              {
                color: themeColors.text,
                borderColor:
                  colorScheme === 'dark' ? 'rgba(236, 237, 238, 0.25)' : 'rgba(0, 0, 0, 0.1)',
                backgroundColor:
                  colorScheme === 'dark' ? 'rgba(236, 237, 238, 0.08)' : themeColors.background,
              },
            ]}
            multiline
          />
          <Pressable
            onPress={handleSend}
            disabled={isSending}
            style={({ pressed }) => [styles.sendButton, (pressed || isSending) && styles.sendPressed]}>
            {isSending ? <ActivityIndicator color="#fff" /> : <ThemedText style={styles.sendText}>Enviar</ThemedText>}
          </Pressable>
        </View>
        </ThemedView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 32,
    paddingBottom: 16,
    gap: 12,
  },
  listContent: {
    gap: 12,
    paddingBottom: 20,
  },
  messageBubble: {
    padding: 16,
    borderRadius: 16,
    maxWidth: '85%',
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#1D8FCE',
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  messageAuthor: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    opacity: 0.7,
  },
  composer: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-end',
  },
  input: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
    maxHeight: 120,
  },
  sendButton: {
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendPressed: {
    opacity: 0.8,
  },
  sendText: {
    color: '#fff',
    fontWeight: '600',
  },
});
