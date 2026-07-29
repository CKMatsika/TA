import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, Alert } from "react-native";
import { useState } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";
import { api } from "../api";

type Props = NativeStackScreenProps<RootStackParamList, "ParentInsights">;

interface WeakTopic {
  topic?: string;
  reason?: string;
}

interface Recommendation {
  id: string;
  title?: string;
  description?: string;
  priority?: string;
}

interface Intervention {
  name?: string;
  type?: string;
  status?: string;
  description?: string;
}

interface ChildData {
  subjectsStudied?: number;
  lessonsCompleted?: number;
  studyConsistency?: string | number;
}

type DataType = {
  insights?: { child?: ChildData; interventions?: Intervention[] };
  weakTopics: WeakTopic[];
  recommendations: Recommendation[];
} | null;

export default function ParentInsightsScreen({ navigation }: Props) {
  const [studentId, setStudentId] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DataType>(null);
  const [error, setError] = useState("");

  const fetchData = () => {
    if (!studentId.trim()) return;
    setLoading(true);
    setError("");
    Promise.all([
      api(`/insights?studentId=${studentId}`).catch(() => null),
      api(`/recommendations?studentId=${studentId}`)
        .then((d: any) => d.items ?? d ?? []).catch(() => []),
      api(`/weak-topics?studentId=${studentId}`)
        .then((d: any) => d.items ?? d ?? []).catch(() => []),
    ])
      .then(([insights, recommendations, weakTopics]) => {
        setData({ insights: insights ?? {}, weakTopics, recommendations } as DataType);
        setLoaded(true);
      })
      .catch(() => setError("Failed to load data"))
      .finally(() => setLoading(false));
  };

  const handleGenerateReport = async () => {
    try {
      await api(`/parent-reports/${studentId}/generate`, {
        method: "POST",
        body: JSON.stringify({
          reportType: "WEEKLY_SUMMARY",
          periodStart: new Date(Date.now() - 7 * 86400000).toISOString(),
          periodEnd: new Date().toISOString(),
        }),
      });
      Alert.alert("Report Generated", "The report has been generated successfully.");
    } catch {
      Alert.alert("Error", "Failed to generate report");
    }
  };

  const child: ChildData | undefined = data?.insights?.child ?? data?.insights;
  const weakTopics: WeakTopic[] = data?.weakTopics ?? [];
  const recommendations: Recommendation[] = data?.recommendations ?? [];
  const interventions: Intervention[] = data?.insights?.interventions ?? [];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Parent Insights</Text>
      <Text style={styles.subtitle}>Monitor your child's progress</Text>

      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Enter Student ID"
          placeholderTextColor="#9CA3AF"
          value={studentId}
          onChangeText={setStudentId}
        />
        <Pressable style={styles.searchBtn} onPress={fetchData}>
          <Text style={styles.searchBtnText}>{loading ? "Loading..." : "Load"}</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.card}>
          <Text style={{ color: "#ef4444" }}>{error}</Text>
        </View>
      ) : null}

      {loaded && child && (
        <>
          <Text style={styles.sectionTitle}>Child Summary</Text>
          <View style={styles.card}>
            <View style={styles.statRow}>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{child.subjectsStudied ?? 0}</Text>
                <Text style={styles.statLabel}>Subjects</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{child.lessonsCompleted ?? 0}</Text>
                <Text style={styles.statLabel}>Lessons</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statValue}>{child.studyConsistency ?? "-"}</Text>
                <Text style={styles.statLabel}>Consistency</Text>
              </View>
            </View>
          </View>

          {weakTopics.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Topics Requiring Support</Text>
              {weakTopics.map((t, i) => (
                <View key={i} style={styles.card}>
                  <Text style={styles.cardTitle}>{t.topic ?? t}</Text>
                  {t.reason && <Text style={styles.cardMeta}>{t.reason}</Text>}
                </View>
              ))}
            </>
          )}

          {recommendations.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Current Recommendations</Text>
              {recommendations.map((r, i) => (
                <View key={r.id ?? i} style={styles.card}>
                  <Text style={styles.cardTitle}>{r.title ?? "Recommendation"}</Text>
                  {r.description && <Text style={styles.cardMeta}>{r.description}</Text>}
                </View>
              ))}
            </>
          )}

          {interventions.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Active Interventions</Text>
              {interventions.map((inv, i) => (
                <View key={i} style={styles.card}>
                  <View style={styles.cardRow}>
                    <Text style={styles.cardTitle}>{inv.name ?? inv.type ?? "Intervention"}</Text>
                    <View style={[styles.badge, { backgroundColor: inv.status === "active" ? "#16a34a" : inv.status === "pending" ? "#C07F26" : "#6B7280" }]}>
                      <Text style={styles.badgeText}>{inv.status ?? "active"}</Text>
                    </View>
                  </View>
                  {inv.description && <Text style={styles.cardMeta}>{inv.description}</Text>}
                </View>
              ))}
            </>
          )}

          <Pressable style={styles.reportBtn} onPress={handleGenerateReport}>
            <Text style={styles.reportBtnText}>Generate Report</Text>
          </Pressable>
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
  cardRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: "600", color: "#16231F" },
  cardMeta: { fontSize: 13, color: "#5B6B64", marginTop: 4 },
  searchRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  input: { flex: 1, backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: "#E7E3D3", fontSize: 14, color: "#16231F" },
  searchBtn: { backgroundColor: "#16231F", borderRadius: 12, paddingHorizontal: 20, justifyContent: "center" },
  searchBtnText: { color: "#F5F3EA", fontWeight: "600", fontSize: 14 },
  statRow: { flexDirection: "row", gap: 12 },
  statBox: { flex: 1, alignItems: "center", padding: 8 },
  statValue: { fontSize: 22, fontWeight: "700", color: "#16231F" },
  statLabel: { fontSize: 11, color: "#5B6B64", marginTop: 4, textAlign: "center" },
  badge: { borderRadius: 6, paddingVertical: 3, paddingHorizontal: 10 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "600" },
  reportBtn: { backgroundColor: "#C07F26", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 20 },
  reportBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
});
