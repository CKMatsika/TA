import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import DashboardScreen from "./src/screens/DashboardScreen";
import NotebookScreen from "./src/screens/NotebookScreen";
import AttendanceScreen from "./src/screens/AttendanceScreen";
import TutorScreen from "./src/screens/TutorScreen";
import CopilotScreen from "./src/screens/CopilotScreen";
import HomeworkScreen from "./src/screens/HomeworkScreen";
import ParentGuidanceScreen from "./src/screens/ParentGuidanceScreen";
import AdaptiveScreen from "./src/screens/AdaptiveScreen";
import CoachScreen from "./src/screens/CoachScreen";
import StudentInsightsScreen from "./src/screens/StudentInsightsScreen";
import ParentInsightsScreen from "./src/screens/ParentInsightsScreen";

export type RootStackParamList = {
  Dashboard: undefined;
  Notebook: { notebookId: string } | undefined;
  Attendance: { classId: string } | undefined;
  Tutor: { studentId: string } | undefined;
  Copilot: undefined;
  Homework: undefined;
  ParentGuidance: undefined;
  Adaptive: undefined;
  Coach: undefined;
  StudentInsights: undefined;
  ParentInsights: undefined;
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
        <Stack.Screen
          name="Tutor"
          component={TutorScreen}
          options={{ title: "AI Tutor" }}
        />
        <Stack.Screen
          name="Copilot"
          component={CopilotScreen}
          options={{ title: "AI Copilot" }}
        />
        <Stack.Screen
          name="Homework"
          component={HomeworkScreen}
          options={{ title: "Homework Assistant" }}
        />
        <Stack.Screen
          name="ParentGuidance"
          component={ParentGuidanceScreen}
          options={{ title: "Parent Guidance" }}
        />
        <Stack.Screen
          name="Adaptive"
          component={AdaptiveScreen}
          options={{ title: "Adaptive Learning" }}
        />
        <Stack.Screen
          name="Coach"
          component={CoachScreen}
          options={{ title: "AI Coach" }}
        />
        <Stack.Screen
          name="StudentInsights"
          component={StudentInsightsScreen}
          options={{ title: "Student Insights" }}
        />
        <Stack.Screen
          name="ParentInsights"
          component={ParentInsightsScreen}
          options={{ title: "Parent Insights" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
