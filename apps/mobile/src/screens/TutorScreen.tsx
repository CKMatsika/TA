import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Tutor">;

export default function TutorScreen({ route }: Props) {
  const { studentId } = route.params ?? {};
  const [message, setMessage] = useState("");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>AI Tutor</Text>
      <Text style={styles.subtitle}>Personalised home-learning assistant</Text>

      <View style={styles.controls}>
        <Pressable style={styles.modeChip}><Text style={styles.chipText}>Explain Simply</Text></Pressable>
        <Pressable style={styles.modeChip}><Text style={styles.chipText}>Give Example</Text></Pressable>
        <Pressable style={styles.modeChip}><Text style={styles.chipText}>Ask Questions</Text></Pressable>
      </View>

      <View style={styles.chatBox}>
        <View style={styles.messageBubble}>
          <Text style={styles.bubbleText}>Hello! I'm your AI tutor. What would you like help with today?</Text>
        </View>
      </View>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Ask a question..."
          value={message}
          onChangeText={setMessage}
        />
        <Pressable style={styles.sendButton}>
          <Text style={styles.sendButtonText}>Send</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 13, color: "#5B6B64", marginTop: 4, marginBottom: 16 },
  controls: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 16 },
  modeChip: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E7E3D3",
  },
  chipText: { fontSize: 12, color: "#16231F" },
  chatBox: { backgroundColor: "#fff", borderRadius: 12, padding: 14, marginBottom: 12, minHeight: 200, borderWidth: 1, borderColor: "#E7E3D3" },
  messageBubble: { backgroundColor: "#F0EFE8", borderRadius: 12, padding: 12, alignSelf: "flex-start", maxWidth: "80%" },
  bubbleText: { fontSize: 14, color: "#16231F", lineHeight: 20 },
  inputRow: { flexDirection: "row", gap: 8 },
  input: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E7E3D3",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  sendButton: { backgroundColor: "#16231F", borderRadius: 8, paddingHorizontal: 18, justifyContent: "center" },
  sendButtonText: { color: "#F5F3EA", fontWeight: "600" },
});
