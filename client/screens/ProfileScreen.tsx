import React from "react";
import { View, StyleSheet, Pressable, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/lib/auth";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import defaultAvatar1 from "../../assets/images/default-avatar-1.png";
import organizerBadge from "../../assets/images/organizer-badge.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function MenuItem({ icon, label, onPress, color }: { icon: string; label: string; onPress: () => void; color?: string }) {
  const { theme } = useTheme();

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuItem, { opacity: pressed ? 0.7 : 1 }]}>
      <Feather name={icon as any} size={22} color={color || theme.text} />
      <ThemedText style={[styles.menuLabel, color ? { color } : null]}>{label}</ThemedText>
      <Feather name="chevron-right" size={20} color={theme.textSecondary} />
    </Pressable>
  );
}

function GuestView() {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();

  return (
    <View style={styles.guestContainer}>
      <View style={[styles.guestCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
        <Feather name="user" size={48} color={theme.textSecondary} />
        <ThemedText style={styles.guestTitle}>Welcome to LaneUp</ThemedText>
        <ThemedText style={[styles.guestSubtitle, { color: theme.textSecondary }]}>
          Sign in to save favorites, register for tournaments, and become an organizer.
        </ThemedText>
        <Button title="Sign In" onPress={() => navigation.navigate("Auth")} style={{ marginTop: Spacing.xl, width: "100%" }} />
        <Pressable onPress={() => navigation.navigate("Auth", { mode: "register" })} style={{ marginTop: Spacing.md }}>
          <ThemedText style={[styles.registerLink, { color: theme.primary }]}>Create an account</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { user, isAuthenticated, isOrganizer, isAdmin, applicationStatus, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          logout();
        },
      },
    ]);
  };

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <View style={{ paddingTop: headerHeight + Spacing.xl, paddingHorizontal: Spacing.lg, flex: 1 }}>
          <GuestView />
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: tabBarHeight }}
      >
        <View style={[styles.profileCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Image source={user?.avatarUrl || defaultAvatar1} style={styles.avatar} contentFit="cover" />
          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <ThemedText style={styles.displayName}>{user?.displayName || user?.username}</ThemedText>
              {isOrganizer ? (
                <Image source={organizerBadge} style={styles.badge} contentFit="contain" />
              ) : null}
            </View>
            <ThemedText style={[styles.email, { color: theme.textSecondary }]}>{user?.email}</ThemedText>
            <View style={[styles.roleBadge, { backgroundColor: theme.badgeBackground }]}>
              <ThemedText style={[styles.roleText, { color: theme.badgeText }]}>
                {user?.role.charAt(0).toUpperCase() + user?.role.slice(1)}
              </ThemedText>
            </View>
          </View>
        </View>

        {isOrganizer ? (
          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
            <ThemedText style={styles.sectionTitle}>Organizer Tools</ThemedText>
            <MenuItem icon="calendar" label="My Tournaments" onPress={() => navigation.navigate("OrganizerDashboard")} />
            <MenuItem icon="plus-circle" label="Create Tournament" onPress={() => navigation.navigate("CreateTournament")} />
          </View>
        ) : applicationStatus === "pending" ? (
          <View style={[styles.statusCard, { backgroundColor: theme.warning + "20" }]}>
            <Feather name="clock" size={20} color={theme.warning} />
            <ThemedText style={[styles.statusText, { color: theme.warning }]}>
              Your organizer application is under review
            </ThemedText>
          </View>
        ) : applicationStatus === "denied" ? (
          <View style={[styles.statusCard, { backgroundColor: theme.error + "20" }]}>
            <Feather name="x-circle" size={20} color={theme.error} />
            <ThemedText style={[styles.statusText, { color: theme.error }]}>
              Your organizer application was not approved
            </ThemedText>
          </View>
        ) : (
          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
            <ThemedText style={styles.sectionTitle}>Become an Organizer</ThemedText>
            <ThemedText style={[styles.sectionDesc, { color: theme.textSecondary }]}>
              Want to post your own tournaments? Apply to become a verified organizer.
            </ThemedText>
            <Button
              title="Apply Now"
              onPress={() => navigation.navigate("OrganizerApplication")}
              variant="secondary"
              style={{ marginTop: Spacing.md }}
            />
          </View>
        )}

        {isAdmin ? (
          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
            <ThemedText style={styles.sectionTitle}>Admin Tools</ThemedText>
            <MenuItem icon="users" label="Approval Queue" onPress={() => navigation.navigate("AdminApproval")} />
          </View>
        ) : null}

        <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <ThemedText style={styles.sectionTitle}>Account</ThemedText>
          <MenuItem icon="bell" label="Notifications" onPress={() => navigation.navigate("Notifications")} />
          <MenuItem icon="log-out" label="Sign Out" onPress={handleLogout} color={theme.error} />
        </View>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  guestContainer: {
    flex: 1,
    justifyContent: "center",
  },
  guestCard: {
    padding: Spacing["2xl"],
    borderRadius: BorderRadius.lg,
    alignItems: "center",
  },
  guestTitle: {
    ...Typography.heading,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  guestSubtitle: {
    ...Typography.body,
    textAlign: "center",
  },
  registerLink: {
    ...Typography.body,
    fontWeight: "600",
  },
  profileCard: {
    flexDirection: "row",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.lg,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  profileInfo: {
    flex: 1,
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  displayName: {
    ...Typography.heading,
  },
  badge: {
    width: 20,
    height: 20,
  },
  email: {
    ...Typography.caption,
    marginTop: Spacing.xs,
  },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    marginTop: Spacing.sm,
  },
  roleText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  section: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  sectionDesc: {
    ...Typography.body,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  menuLabel: {
    flex: 1,
    ...Typography.body,
  },
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  statusText: {
    ...Typography.body,
    flex: 1,
  },
});
