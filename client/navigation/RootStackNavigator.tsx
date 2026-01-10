import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import MainTabNavigator from "@/navigation/MainTabNavigator";
import AuthScreen from "@/screens/AuthScreen";
import TournamentDetailScreen from "@/screens/TournamentDetailScreen";
import RegistrationScreen from "@/screens/RegistrationScreen";
import OrganizerDashboardScreen from "@/screens/OrganizerDashboardScreen";
import CreateTournamentScreen from "@/screens/CreateTournamentScreen";
import EditTournamentScreen from "@/screens/EditTournamentScreen";
import TournamentRegistrationsScreen from "@/screens/TournamentRegistrationsScreen";
import OrganizerApplicationScreen from "@/screens/OrganizerApplicationScreen";
import AdminApprovalScreen from "@/screens/AdminApprovalScreen";
import NotificationsScreen from "@/screens/NotificationsScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  Auth: { mode?: "login" | "register" } | undefined;
  TournamentDetail: { id: string };
  Registration: { tournamentId: string; tournamentName: string };
  OrganizerDashboard: undefined;
  CreateTournament: undefined;
  EditTournament: { id: string };
  TournamentRegistrations: { tournamentId: string; tournamentName: string };
  OrganizerApplication: undefined;
  AdminApproval: undefined;
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Auth"
        component={AuthScreen}
        options={{
          presentation: "modal",
          headerTitle: "Sign In",
        }}
      />
      <Stack.Screen
        name="TournamentDetail"
        component={TournamentDetailScreen}
        options={{
          headerTitle: "Tournament",
        }}
      />
      <Stack.Screen
        name="Registration"
        component={RegistrationScreen}
        options={{
          presentation: "modal",
          headerTitle: "Register",
        }}
      />
      <Stack.Screen
        name="OrganizerDashboard"
        component={OrganizerDashboardScreen}
        options={{
          headerTitle: "My Tournaments",
        }}
      />
      <Stack.Screen
        name="CreateTournament"
        component={CreateTournamentScreen}
        options={{
          presentation: "modal",
          headerTitle: "Create Tournament",
        }}
      />
      <Stack.Screen
        name="EditTournament"
        component={EditTournamentScreen}
        options={{
          headerTitle: "Edit Tournament",
        }}
      />
      <Stack.Screen
        name="TournamentRegistrations"
        component={TournamentRegistrationsScreen}
        options={{
          headerTitle: "Registrations",
        }}
      />
      <Stack.Screen
        name="OrganizerApplication"
        component={OrganizerApplicationScreen}
        options={{
          presentation: "modal",
          headerTitle: "Become an Organizer",
        }}
      />
      <Stack.Screen
        name="AdminApproval"
        component={AdminApprovalScreen}
        options={{
          headerTitle: "Approval Queue",
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          headerTitle: "Notifications",
        }}
      />
    </Stack.Navigator>
  );
}
