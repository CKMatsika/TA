import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Copilot">;

export default function CopilotScreen({}: Props) {
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>AI Copilot</Text>
      <Text style={styles.subtitle}>Draft lessons, quizzes, and study aids</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Draft Lesson Plan</Text>
        <TextInput style={styles.input} placeholder="Subject" value={subject} onChangeText={setSubject} />
        <TextInput style={styles.input} placeholder="Topic" value={topic} onChangeText={setTopic} />
        <Pressable style={styles.button}><Text style={styles.buttonText}>Generate Lesson</Text></Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Actions</Text>
        <Pressable style={styles.actionRow}><Text style={styles.actionText}>Generate Quiz Questions</Text></Pressable>
        <Pressable style={styles.actionRow}><Text style={styles.actionText}>Create Study Guide</Text></Pressable>
        <Pressable style={styles.actionRow}><Text style={styles.actionText}>Summarise Topic</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 13, color: "#5B6B64", marginTop: 4, marginBottom: 20 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#E7E3D3", marginBottom: 14 },
  cardTitle: { fontSize: 16, fontWeight: "600", color: "#16231F", marginBottom: 12 },
  input: {
    backgroundColor: "#F5F3EA",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E7E3D3",
  },
  button: { backgroundColor: "#16231F", borderRadius: 8, paddingVertical: 12, alignItems: "center", marginTop: 4 },
  buttonText: { color: "#F5F3EA", fontWeight: "600" },
  actionRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F0EFE8" },
  actionText: { fontSize: 15, color: "#16231F" },
});
