import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Notebook">;

export default function NotebookScreen({ route }: Props) {
  const [question, setQuestion] = useState("");

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Form 3B — Mathematics</Text>
      <Text style={styles.subtitle}>4 sources</Text>

      <View style={styles.askBox}>
        <TextInput
          style={styles.input}
          placeholder="Ask this notebook a question..."
          value={question}
          onChangeText={setQuestion}
        />
        <Pressable style={styles.askButton}>
          <Text style={styles.askButtonText}>Ask</Text>
        </Pressable>
      </View>

      <Text style={styles.hint}>
        Answers are grounded only in this notebook's uploaded sources, with
        citations back to where they came from — the same as on desktop.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20 },
  title: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 13, color: "#5B6B64", marginTop: 4, marginBottom: 20 },
  askBox: { flexDirection: "row", gap: 8 },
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
  askButton: {
    backgroundColor: "#16231F",
    borderRadius: 8,
    paddingHorizontal: 18,
    justifyContent: "center",
  },
  askButtonText: { color: "#F5F3EA", fontWeight: "600" },
  hint: { fontSize: 12, color: "#5B6B64", marginTop: 14, lineHeight: 18 },
});
