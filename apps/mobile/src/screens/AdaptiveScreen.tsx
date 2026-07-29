import { View, Text, StyleSheet, ScrollView, Pressable, TextInput } from "react-native";
import { useState, useEffect } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

const API = "http://localhost:4000/api/v1/adaptive-learning";

type Props = NativeStackScreenProps<RootStackParamList, "Adaptive">;

export default function AdaptiveScreen({ navigation }: Props) {
  const [goals, setGoals] = useState<any[]>([]);
  const [engagement, setEngagement] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any>(null);

  useEffect(() => {
    fetch(`${API}/goals`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then((d) => setGoals(d.items ?? [])).catch(() => {});
    fetch(`${API}/engagement`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then(setEngagement).catch(() => {});
    fetch(`${API}/recommendations/enhanced`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then(setRecommendations).catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Adaptive Learning</Text>
      <Text style={styles.subtitle}>Your personalized journey</Text>

      {engagement && (
        <View style={styles.scoreRow}>
          <View style={styles.scoreBox}>
            <Text style={[styles.scoreValue, { color: engagement.engagementScore >= 0.5 ? "#16a34a" : "#ef4444" }]}>
              {(engagement.engagementScore * 100).toFixed(0)}%
            </Text>
            <Text style={styles.scoreLabel}>Engagement</Text>
          </View>
          <View style={styles.scoreBox}>
            <Text style={[styles.scoreValue, { color: engagement.confidenceScore >= 0.5 ? "#16a34a" : "#ef4444" }]}>
              {(engagement.confidenceScore * 100).toFixed(0)}%
            </Text>
            <Text style={styles.scoreLabel}>Confidence</Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Learning Goals</Text>
      {goals.map((g) => (
        <View key={g.id} style={styles.card}>
          <View style={styles.cardRow}>
            <Text style={styles.cardTitle}>{g.goalType.replace(/_/g, " ")}</Text>
            <Text style={styles.cardBadge}>{g.current}/{g.target}</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(100, (g.current / g.target) * 100)}%`, backgroundColor: g.achieved ? "#16a34a" : "#C07F26" }]} />
          </View>
        </View>
      ))}

      {recommendations && (
        <>
          <Text style={styles.sectionTitle}>AI Recommendations</Text>
          <View style={styles.card}>
            <Text style={styles.cardMeta}>Difficulty: <Text style={{ fontWeight: "600" }}>{recommendations.recommendedDifficulty}</Text></Text>
            <Text style={styles.cardMeta}>Pace: <Text style={{ fontWeight: "600" }}>{recommendations.recommendedPace}</Text></Text>
            <Text style={styles.cardMeta}>Style: <Text style={{ fontWeight: "600" }}>{recommendations.recommendedExplanationStyle}</Text></Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  content: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: "700", color: "#16231F" },
  subtitle: { fontSize: 14, color: "#5B6B64", marginTop: 4, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: "#16231F", marginTop: 20, marginBottom: 10 },
  scoreRow: { flexDirection: "row", gap: 12, marginBottom: 8 },
  scoreBox: { flex: 1, backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#E7E3D3", alignItems: "center" },
  scoreValue: { fontSize: 28, fontWeight: "700" },
  scoreLabel: { fontSize: 12, color: "#5B6B64", marginTop: 4 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#E7E3D3", marginBottom: 10 },
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: "#16231F" },
  cardBadge: { fontSize: 13, color: "#5B6B64" },
  cardMeta: { fontSize: 13, color: "#5B6B64", marginBottom: 4 },
  progressBar: { height: 6, backgroundColor: "#E7E3D3", borderRadius: 3 },
  progressFill: { height: 6, borderRadius: 3 },
});
