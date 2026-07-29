import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useEffect, useRef } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

const API = "http://localhost:4000/api/v1/adaptive-learning";

type Props = NativeStackScreenProps<RootStackParamList, "Coach">;

export default function CoachScreen({ navigation }: Props) {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    fetch(`${API}/ai-coach/sessions`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json())
      .then((data) => {
        const sessions = data.items ?? [];
        if (sessions.length > 0) {
          const sid = sessions[0].id;
          setSessionId(sid);
          fetch(`${API}/ai-coach/sessions/${sid}/messages`, { headers: { Authorization: `Bearer mock` } })
            .then((r) => r.json())
            .then((d) => setMessages(d.items ?? []));
        }
      })
      .catch(() => {});
  }, []);

  async function send() {
    if (!input.trim() || sending) return;
    let sid = sessionId;
    if (!sid) {
      const r = await fetch(`${API}/ai-coach/sessions`, { method: "POST", headers: { Authorization: `Bearer mock`, "Content-Type": "application/json" }, body: JSON.stringify({ context: "general" }) });
      if (!r.ok) return;
      const s = await r.json();
      sid = s.id;
      setSessionId(sid);
    }
    const userMsg = { content: input, role: "user", createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    try {
      const r = await fetch(`${API}/ai-coach/sessions/${sid}/chat`, { method: "POST", headers: { Authorization: `Bearer mock`, "Content-Type": "application/json" }, body: JSON.stringify({ message: input }) });
      if (r.ok) { const reply = await r.json(); setMessages((prev) => [...prev, reply]); }
    } finally {
      setSending(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView ref={scrollRef} style={styles.screen} contentContainerStyle={styles.content} onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
        {messages.length === 0 && (
          <Text style={styles.emptyText}>Start a conversation with your AI coach. Ask about study tips, explanations, or learning strategies.</Text>
        )}
        {messages.map((m, i) => (
          <View key={i} style={[styles.bubble, m.role === "user" ? styles.userBubble : styles.coachBubble]}>
            <Text style={[styles.bubbleText, m.role === "user" ? styles.userText : styles.coachText]}>{m.content}</Text>
            <Text style={[styles.bubbleTime, m.role === "user" ? { color: "#9ca3af" } : { color: "#5B6B64" }]}>{m.role}</Text>
          </View>
        ))}
        {sending && (
          <View style={[styles.bubble, styles.coachBubble]}>
            <Text style={[styles.bubbleText, styles.coachText]}>Thinking...</Text>
          </View>
        )}
      </ScrollView>
      <View style={styles.inputRow}>
        <TextInput value={input} onChangeText={setInput} placeholder="Ask your coach..." placeholderTextColor="#9ca3af" style={styles.input} onSubmitEditing={send} />
        <Pressable style={[styles.sendBtn, sending && { opacity: 0.5 }]} onPress={send} disabled={sending}>
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 16, paddingBottom: 16 },
  emptyText: { color: "#5B6B64", textAlign: "center", marginTop: 60, fontSize: 14, lineHeight: 22, paddingHorizontal: 20 },
  bubble: { maxWidth: "80%", padding: 12, borderRadius: 12, marginBottom: 10 },
  userBubble: { backgroundColor: "#16231F", alignSelf: "flex-end", borderBottomRightRadius: 4 },
  coachBubble: { backgroundColor: "#fff", alignSelf: "flex-start", borderWidth: 1, borderColor: "#E7E3D3", borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  userText: { color: "#F5F3EA" },
  coachText: { color: "#16231F" },
  bubbleTime: { fontSize: 10, marginTop: 4 },
  inputRow: { flexDirection: "row", padding: 12, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: "#E7E3D3", gap: 8 },
  input: { flex: 1, backgroundColor: "#F5F3EA", borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: "#16231F" },
  sendBtn: { backgroundColor: "#16231F", borderRadius: 8, paddingHorizontal: 20, justifyContent: "center" },
  sendText: { color: "#F5F3EA", fontWeight: "600", fontSize: 14 },
});
