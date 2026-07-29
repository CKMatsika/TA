import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { useState, useEffect } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

const API = "http://localhost:4000/api/v1/learning-intelligence";

type Props = NativeStackScreenProps<RootStackParamList, "StudentInsights">;

export default function StudentInsightsScreen({ navigation }: Props) {
  const [insights, setInsights] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [weakTopics, setWeakTopics] = useState<any[]>([]);

  useEffect(() => {
    fetch(`${API}/insights`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then(setInsights).catch(() => {});
    fetch(`${API}/recommendations`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then((d) => setRecommendations(d.items ?? [])).catch(() => {});
    fetch(`${API}/weak-topics`, { headers: { Authorization: `Bearer mock` } })
      .then((r) => r.json()).then((d) => setWeakTopics(d.items ?? [])).catch(() => {});
  }, []);

  const handleAccept = (id: string) => {
    Alert.alert("Accepted", "Recommendation accepted");
  };

  const handleDismiss = (id: string) => {
    Alert.alert("Dismissed", "Recommendation dismissed");
  };

  const weekData = insights?.thisWeek ?? {};
  const strengths = insights?.strengths ?? [];
  const priorityAreas = (insights?.priorityAreas ?? []).slice(0, 3);
  const nextAction = insights?.nextBestAction;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Learning Insights</Text>
      <Text style={styles.subtitle}>Track your progress</Text>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>This Week</Text>
        <View style={styles.statRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{weekData.studyConsistency ?? "-"}</Text>
            <Text style={styles.statLabel}>Consistency</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{weekData.revisionDue ?? 0}</Text>
            <Text style={styles.statLabel}>Due for Revision</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{weekData.subjectsStudied ?? 0}</Text>
            <Text style={styles.statLabel}>Subjects</Text>
          </View>
        </View>
      </View>

      {strengths.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Your Strengths</Text>
          {strengths.map((s: any, i: number) => (
            <View key={i} style={styles.card}>
              <Text style={styles.cardTitle}>{s.topic ?? s}</Text>
            </View>
          ))}
        </>
      )}

      {priorityAreas.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Priority Areas</Text>
          {priorityAreas.map((p: any, i: number) => (
            <View key={i} style={styles.card}>
              <Text style={styles.cardTitle}>{p.topic ?? p}</Text>
              {p.reason && <Text style={styles.cardMeta}>{p.reason}</Text>}
            </View>
          ))}
        </>
      )}

      {nextAction && (
        <>
          <Text style={styles.sectionTitle}>Next Best Action</Text>
          <View style={styles.highlightCard}>
            <Text style={styles.cardTitle}>{nextAction.title ?? nextAction}</Text>
            {nextAction.description && <Text style={styles.cardMeta}>{nextAction.description}</Text>}
          </View>
        </>
      )}

      {recommendations.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recommendations</Text>
          {recommendations.map((r: any) => (
            <View key={r.id ?? Math.random()} style={styles.card}>
              <Text style={styles.cardTitle}>{r.title ?? r.topic ?? "Recommendation"}</Text>
              {r.description && <Text style={styles.cardMeta}>{r.description}</Text>}
              <View style={styles.buttonRow}>
                <Pressable style={styles.acceptBtn} onPress={() => handleAccept(r.id)}>
                  <Text style={styles.acceptBtnText}>Accept</Text>
                </Pressable>
                <Pressable style={styles.dismissBtn} onPress={() => handleDismiss(r.id)}>
                  <Text style={styles.dismissBtnText}>Dismiss</Text>
                </Pressable>
              </View>
            </View>
          ))}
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
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#E7E3D3", marginBottom: 10 },
  highlightCard: { backgroundColor: "#fff", borderRadius: 12, padding: 16, borderWidth: 2, borderColor: "#C07F26", marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: "#16231F" },
  cardMeta: { fontSize: 13, color: "#5B6B64", marginTop: 4 },
  statRow: { flexDirection: "row", gap: 12 },
  statBox: { flex: 1, alignItems: "center", padding: 8 },
  statValue: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  statLabel: { fontSize: 11, color: "#5B6B64", marginTop: 4, textAlign: "center" },
  buttonRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  acceptBtn: { backgroundColor: "#16231F", borderRadius: 8, paddingVertical: 8, paddingHorizontal: 20 },
  acceptBtnText: { color: "#F5F3EA", fontWeight: "600", fontSize: 13 },
  dismissBtn: { borderRadius: 8, paddingVertical: 8, paddingHorizontal: 20, borderWidth: 1, borderColor: "#E7E3D3" },
  dismissBtnText: { color: "#5B6B64", fontWeight: "600", fontSize: 13 },
});
