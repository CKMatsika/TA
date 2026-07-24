import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardScreen from "./src/screens/DashboardScreen";
import NotebookScreen from "./src/screens/NotebookScreen";
import AttendanceScreen from "./src/screens/AttendanceScreen";

export type RootStackParamList = {
  Dashboard: undefined;
  Notebook: { notebookId: string } | undefined;
  Attendance: { classId: string } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerStyle: { backgroundColor: "#16231F" },
          headerTintColor: "#F5F3EA",
          headerTitleStyle: { fontWeight: "600" },
        }}
      >
        <Stack.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ title: "Teacher Assistant" }}
        />
        <Stack.Screen
          name="Notebook"
          component={NotebookScreen}
          options={{ title: "Notebook" }}
        />
        <Stack.Screen
          name="Attendance"
          component={AttendanceScreen}
          options={{ title: "Attendance" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
