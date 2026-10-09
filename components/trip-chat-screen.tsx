import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../context/auth-context";
import { apiRequest } from "../lib/api-client";
import { Ionicons } from "../lib/icons";
import { colors } from "./theme";

type ChatMessage = { _id: string; senderId: string; senderName?: string; text: string; createdAt: string };

const time = (value: string) => new Date(value).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });

/** Text chat with the customer of one trip or delivery. */
export function TripChatScreen({ bookingId, title, onBack }: { bookingId: string; title?: string; onBack: () => void }) {
  const { token, user } = useAuth();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<ChatMessage>>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || !bookingId) return;
    try {
      setMessages(await apiRequest<ChatMessage[]>(`chats/booking/${encodeURIComponent(bookingId)}`, { token }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load messages.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, token]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [load]);

  const send = async () => {
    const text = draft.trim();
    if (!text || !token || sending) return;
    setSending(true);
    setError("");
    try {
      const saved = await apiRequest<ChatMessage>("chats/message", { method: "POST", token, body: { bookingId, text } });
      setDraft("");
      setMessages((current) => [...current, saved]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Message not sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[local.page, { paddingTop: insets.top }]}>
      <View style={local.header}>
        <Pressable accessibilityLabel="Go back" hitSlop={12} onPress={onBack}><Ionicons name="arrow-back" size={24} color={colors.ink} /></Pressable>
        <Text numberOfLines={1} style={local.title}>{title || "Customer"}</Text>
      </View>
      <KeyboardAvoidingView style={local.body} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {loading ? <ActivityIndicator style={local.loading} color={colors.navy} /> : null}
        <FlatList
          ref={list}
          data={messages}
          keyExtractor={(item) => item._id}
          contentContainerStyle={local.list}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={loading ? null : <Text style={local.empty}>Message the customer about pickup or delivery. Phone numbers can't be shared in chat.</Text>}
          renderItem={({ item }) => {
            const mine = item.senderId === user?.id;
            return (
              <View style={[local.bubble, mine ? local.mine : local.theirs]}>
                <Text style={[local.text, mine && local.mineText]}>{item.text}</Text>
                <Text style={[local.time, mine && local.mineTime]}>{time(item.createdAt)}</Text>
              </View>
            );
          }}
        />
        {error ? <Text style={local.error}>{error}</Text> : null}
        <View style={[local.composer, { paddingBottom: Math.max(12, insets.bottom + 6) }]}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="Type a message" placeholderTextColor={colors.placeholder}
            style={local.input} multiline maxLength={1000} />
          <Pressable accessibilityLabel="Send message" disabled={!draft.trim() || sending} onPress={() => void send()}
            style={[local.send, (!draft.trim() || sending) && local.sendDisabled]}>
            {sending ? <ActivityIndicator color={colors.white} /> : <Ionicons name="send" size={19} color={colors.white} />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const local = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: colors.white },
  title: { flex: 1, color: colors.ink, fontSize: 18, fontWeight: "600" },
  body: { flex: 1 },
  loading: { marginTop: 24 },
  list: { flexGrow: 1, padding: 16, gap: 8 },
  empty: { marginTop: 40, color: colors.muted, fontSize: 14, textAlign: "center", lineHeight: 20 },
  bubble: { maxWidth: "80%", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16, gap: 2 },
  mine: { alignSelf: "flex-end", backgroundColor: colors.navy, borderBottomRightRadius: 4 },
  theirs: { alignSelf: "flex-start", backgroundColor: colors.white, borderBottomLeftRadius: 4 },
  text: { color: colors.ink, fontSize: 15, lineHeight: 21 },
  mineText: { color: colors.white },
  time: { alignSelf: "flex-end", color: colors.muted, fontSize: 11 },
  mineTime: { color: "#c9c9f2" },
  error: { paddingHorizontal: 16, paddingBottom: 6, color: "#b42318", fontSize: 13 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 10, paddingHorizontal: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white },
  input: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 22, backgroundColor: colors.background, color: colors.ink, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  sendDisabled: { opacity: 0.4 },
});
