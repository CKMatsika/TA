import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Dashboard">;

export default function DashboardScreen({ navigation }: Props) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Good morning.</Text>
      <Text style={styles.subtitle}>3 classes scheduled today</Text>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Attendance", { classId: "class-1" })}
      >
        <Text style={styles.cardEyebrow}>TODAY · 8:00 AM</Text>
        <Text style={styles.cardTitle}>Form 3B — Mathematics</Text>
        <Text style={styles.cardMeta}>Tap to take attendance</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Notebook", { notebookId: "nb-1" })}
      >
        <Text style={styles.cardEyebrow}>NOTEBOOK</Text>
        <Text style={styles.cardTitle}>Form 3B — Mathematics</Text>
        <Text style={styles.cardMeta}>4 sources · ask a quick question</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Tutor", { studentId: "s-1" })}
      >
        <Text style={styles.cardEyebrow}>AI TUTOR</Text>
        <Text style={styles.cardTitle}>Personalised Home-Learning</Text>
        <Text style={styles.cardMeta}>Explain, practise, and assess</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Copilot")}
      >
        <Text style={styles.cardEyebrow}>AI COPILOT</Text>
        <Text style={styles.cardTitle}>Draft Lessons & Quizzes</Text>
        <Text style={styles.cardMeta}>Generate teaching materials in seconds</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Homework")}
      >
        <Text style={styles.cardEyebrow}>HOMEWORK</Text>
        <Text style={styles.cardTitle}>Homework Assistant</Text>
        <Text style={styles.cardMeta}>Socratic hints and step-by-step guidance</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("ParentGuidance")}
      >
        <Text style={styles.cardEyebrow}>PARENTS</Text>
        <Text style={styles.cardTitle}>Parent Guidance Reports</Text>
        <Text style={styles.cardMeta}>Weekly summaries and progress insights</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Adaptive")}
      >
        <Text style={styles.cardEyebrow}>LEARNING</Text>
        <Text style={styles.cardTitle}>Adaptive Learning</Text>
        <Text style={styles.cardMeta}>Personalized goals and recommendations</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("Coach")}
      >
        <Text style={styles.cardEyebrow}>COACH</Text>
        <Text style={styles.cardTitle}>AI Learning Coach</Text>
        <Text style={styles.cardMeta}>Study tips and guidance</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("StudentInsights")}
      >
        <Text style={styles.cardEyebrow}>INSIGHTS</Text>
        <Text style={styles.cardTitle}>Student Insights</Text>
        <Text style={styles.cardMeta}>Learning progress and recommendations</Text>
      </Pressable>

      <Pressable
        style={styles.card}
        onPress={() => navigation.navigate("ParentInsights")}
      >
        <Text style={styles.cardEyebrow}>INSIGHTS</Text>
        <Text style={styles.cardTitle}>Parent Insights</Text>
        <Text style={styles.cardMeta}>Monitor your child's learning journey</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20 },
  title: { fontSize: 26, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 14, color: "#5B6B64", marginTop: 4, marginBottom: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E7E3D3",
    marginBottom: 12,
  },
  cardEyebrow: {
    fontSize: 11,
    color: "#C07F26",
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  cardTitle: { fontSize: 17, fontWeight: "600", color: "#16231F", marginTop: 6 },
  cardMeta: { fontSize: 13, color: "#5B6B64", marginTop: 4 },
});
