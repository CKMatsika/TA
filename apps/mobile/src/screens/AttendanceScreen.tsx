import { useState } from "react";
import { View, Text, Pressable, StyleSheet, FlatList } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../../App";

type Props = NativeStackScreenProps<RootStackParamList, "Attendance">;

const demoStudents = ["Tadiwa M.", "Rutendo C.", "Farai N.", "Chido K.", "Tanaka B."];

export default function AttendanceScreen({}: Props) {
  const [present, setPresent] = useState<Record<string, boolean>>({});

  const toggle = (name: string) =>
    setPresent((prev) => ({ ...prev, [name]: !prev[name] }));

  return (
    <View style={styles.screen}>
      <FlatList
        data={demoStudents}
        keyExtractor={(item) => item}
        contentContainerStyle={{ padding: 20 }}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => toggle(item)}>
            <Text style={styles.name}>{item}</Text>
            <View style={[styles.dot, present[item] && styles.dotPresent]} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F5F3EA" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E7E3D3",
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 8,
  },
  name: { fontSize: 15, color: "#16231F" },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#E7E3D3",
  },
  dotPresent: { backgroundColor: "#D99A3D", borderColor: "#D99A3D" },
});
