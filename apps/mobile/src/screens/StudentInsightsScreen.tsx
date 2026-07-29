import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { useState, useEffect } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { api } from "../api";

type Props = NativeStackScreenProps<RootStackParamList, "StudentInsights">;

interface LearningInsight {
  thisWeek?: { studyConsistency?: number; revisionDue?: number; subjectsStudied?: number };
  strengths?: { topic: string }[];
  priorityAreas?: { topic: string; reason?: string }[];
  nextBestAction?: { title: string; description?: string };
}

interface Recommendation {
  id: string;
  title?: string;
  description?: string;
  priority?: string;
  status?: string;
}

interface WeakTopic {
  id: string;
  topic?: string;
  reason?: string;
}

export default function StudentInsightsScreen({ navigation }: Props) {
  const [insights, setInsights] = useState<LearningInsight | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api<LearningInsight>("/insights").catch(() => null),
      api<{ items?: Recommendation[] }>("/recommendations")
        .then((d) => d.items ?? []).catch(() => [] as Recommendation[]),
      api<{ items?: WeakTopic[] }>("/weak-topics")
        .then((d) => d.items ?? []).catch(() => [] as WeakTopic[]),
    ]).then(([i, r, w]) => {
      setInsights(i);
      setRecommendations(r);
      setWeakTopics(w);
    }).catch(() => setError("Failed to load insights"))
      .finally(() => setLoading(false));
  }, []);

  async function handleAccept(id: string) {
    try {
      await api(`/recommendations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "ACCEPTED" }),
      });
      setRecommendations(recommendations.map((r) =>
        r.id === id ? { ...r, status: "ACCEPTED" } : r
      ));
      Alert.alert("Accepted", "Recommendation accepted");
    } catch {
      Alert.alert("Error", "Failed to accept recommendation");
    }
  }

  async function handleDismiss(id: string) {
    try {
      await api(`/recommendations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "DISMISSED", dismissedReason: "not_relevant" }),
      });
      setRecommendations(recommendations.filter((r) => r.id !== id));
      Alert.alert("Dismissed", "Recommendation dismissed");
    } catch {
      Alert.alert("Error", "Failed to dismiss recommendation");
    }
  }

  if (loading) {
    return (
      <View style={[styles.screen, { justifyContent: "center", alignItems: "center" }]}>
        <Text style={{ color: "#5B6B64" }}>Loading insights...</Text>
      </View>
    );
  }

  const weekData = insights?.thisWeek ?? {};
  const strengths = insights?.strengths ?? [];
  const priorityAreas = (insights?.priorityAreas ?? []).slice(0, 3);
  const nextAction = insights?.nextBestAction;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Learning Insights</Text>
      <Text style={styles.subtitle}>Track your progress</Text>

      {error ? (
        <View style={styles.card}>
          <Text style={{ color: "#ef4444" }}>{error}</Text>
        </View>
      ) : null}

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
          {strengths.map((s, i) => (
            <View key={i} style={styles.card}>
              <Text style={styles.cardTitle}>{s.topic ?? s}</Text>
            </View>
          ))}
        </>
      )}

      {priorityAreas.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Priority Areas</Text>
          {priorityAreas.map((p, i) => (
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
          {recommendations.map((r) => (
            <View key={r.id ?? Math.random()} style={styles.card}>
              <Text style={styles.cardTitle}>{r.title ?? "Recommendation"}</Text>
              {r.description && <Text style={styles.cardMeta}>{r.description}</Text>}
              {r.status !== "ACCEPTED" && r.status !== "DISMISSED" && (
                <View style={styles.buttonRow}>
                  <Pressable style={styles.acceptBtn} onPress={() => handleAccept(r.id)}>
                    <Text style={styles.acceptBtnText}>Accept</Text>
                  </Pressable>
                  <Pressable style={styles.dismissBtn} onPress={() => handleDismiss(r.id)}>
                    <Text style={styles.dismissBtnText}>Dismiss</Text>
                  </Pressable>
                </View>
              )}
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
