import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Homework">;

export default function HomeworkScreen({}: Props) {
  const [question, setQuestion] = useState("");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Homework Assistant</Text>
      <Text style={styles.subtitle}>Socratic guidance — not answers</Text>

      <View style={styles.askBox}>
        <TextInput
          style={styles.input}
          placeholder="Paste your homework question..."
          value={question}
          onChangeText={setQuestion}
          multiline
        />
        <Pressable style={styles.button}><Text style={styles.buttonText}>Get Help</Text></Pressable>
      </View>

      <View style={styles.hintButtons}>
        <Pressable style={styles.hintChip}><Text style={styles.chipText}>Concept Reminder</Text></Pressable>
        <Pressable style={styles.hintChip}><Text style={styles.chipText}>Small Hint</Text></Pressable>
        <Pressable style={styles.hintChip}><Text style={styles.chipText}>Similar Example</Text></Pressable>
        <Pressable style={styles.hintChip}><Text style={styles.chipText}>Check My Answer</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 13, color: "#5B6B64", marginTop: 4, marginBottom: 20 },
  askBox: { gap: 10, marginBottom: 16 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E7E3D3",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 100,
    textAlignVertical: "top",
  },
  button: { backgroundColor: "#16231F", borderRadius: 8, paddingVertical: 12, alignItems: "center" },
  buttonText: { color: "#F5F3EA", fontWeight: "600" },
  hintButtons: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  hintChip: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#E7E3D3",
  },
  chipText: { fontSize: 12, color: "#16231F" },
});
