import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "ParentGuidance">;

export default function ParentGuidanceScreen({}: Props) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Parent Guidance</Text>
      <Text style={styles.subtitle}>Support your child's learning journey</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Your Children</Text>
        <View style={styles.studentRow}>
          <View style={styles.avatar}><Text style={styles.avatarText}>JM</Text></View>
          <View style={styles.studentInfo}>
            <Text style={styles.studentName}>James Mwangi</Text>
            <Text style={styles.studentDetail}>Form 3B · Mathematics, English</Text>
          </View>
          <Pressable style={styles.tagSuccess}><Text style={styles.tagText}>On Track</Text></Pressable>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>This Week's Reports</Text>
        <View style={styles.reportRow}>
          <Text style={styles.reportTitle}>Weekly Progress Summary</Text>
          <Text style={styles.reportMeta}>Updated 2h ago</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportTitle}>Homework Completion Rate</Text>
          <Text style={styles.reportMeta}>87% · +5% vs last week</Text>
        </View>
        <View style={styles.reportRow}>
          <Text style={styles.reportTitle}>Struggling Topics</Text>
          <Text style={styles.reportMeta}>Quadratic equations, essay structure</Text>
        </View>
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
  cardLabel: { fontSize: 12, fontWeight: "600", color: "#C07F26", letterSpacing: 0.5, marginBottom: 12 },
  studentRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#16231F", justifyContent: "center", alignItems: "center" },
  avatarText: { color: "#F5F3EA", fontWeight: "700", fontSize: 13 },
  studentInfo: { flex: 1 },
  studentName: { fontSize: 15, fontWeight: "600", color: "#16231F" },
  studentDetail: { fontSize: 12, color: "#5B6B64", marginTop: 2 },
  tagSuccess: { backgroundColor: "#E3F5E3", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { fontSize: 11, color: "#1B5E20", fontWeight: "600" },
  reportRow: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F0EFE8" },
  reportTitle: { fontSize: 14, color: "#16231F" },
  reportMeta: { fontSize: 12, color: "#5B6B64", marginTop: 2 },
});
