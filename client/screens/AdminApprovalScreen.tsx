import React, { useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable, Alert, ActivityIndicator, Animated } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { usePendingApplications, useApproveApplication, useDenyApplication } from "@/lib/api";
import type { OrganizerApplication } from "@/lib/types";

function ApplicationCard({ application }: { application: OrganizerApplication }) {
  const { theme } = useTheme();
  const approveMutation = useApproveApplication();
  const denyMutation = useDenyApplication();

  const handleApprove = () => {
    Alert.alert("Approve Application", "Are you sure you want to approve this organizer?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Approve",
        onPress: async () => {
          try {
            await approveMutation.mutateAsync({ id: application.id });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  const handleDeny = () => {
    Alert.prompt(
      "Deny Application",
      "Please provide a reason (optional):",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Deny",
          style: "destructive",
          onPress: async (notes) => {
            try {
              await denyMutation.mutateAsync({ id: application.id, adminNotes: notes });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error: any) {
              Alert.alert("Error", error.message);
            }
          },
        },
      ],
      "plain-text"
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const isPending = approveMutation.isPending || denyMutation.isPending;

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <ThemedText style={styles.centerName}>{application.bowlingCenterName}</ThemedText>
          <ThemedText style={[styles.location, { color: theme.textSecondary }]}>
            {application.bowlingCenterLocation}
          </ThemedText>
        </View>
        <ThemedText style={[styles.date, { color: theme.textSecondary }]}>
          {formatDate(application.createdAt)}
        </ThemedText>
      </View>

      {application.usbcNumber ? (
        <View style={styles.detailRow}>
          <Feather name="hash" size={14} color={theme.textSecondary} />
          <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
            USBC: {application.usbcNumber}
          </ThemedText>
        </View>
      ) : null}

      {application.websiteLink ? (
        <View style={styles.detailRow}>
          <Feather name="link" size={14} color={theme.textSecondary} />
          <ThemedText style={[styles.detailText, { color: theme.textSecondary }]} numberOfLines={1}>
            {application.websiteLink}
          </ThemedText>
        </View>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          onPress={handleDeny}
          disabled={isPending}
          style={({ pressed }) => [
            styles.denyButton,
            { backgroundColor: theme.error + "20", opacity: pressed || isPending ? 0.5 : 1 }
          ]}
        >
          {denyMutation.isPending ? (
            <ActivityIndicator size="small" color={theme.error} />
          ) : (
            <>
              <Feather name="x" size={18} color={theme.error} />
              <ThemedText style={[styles.denyText, { color: theme.error }]}>Deny</ThemedText>
            </>
          )}
        </Pressable>

        <Pressable
          onPress={handleApprove}
          disabled={isPending}
          style={({ pressed }) => [
            styles.approveButton,
            { backgroundColor: theme.success, opacity: pressed || isPending ? 0.5 : 1 }
          ]}
        >
          {approveMutation.isPending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Feather name="check" size={18} color="#fff" />
              <ThemedText style={styles.approveText}>Approve</ThemedText>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Feather name="check-circle" size={64} color={theme.success} />
      <ThemedText style={styles.emptyTitle}>All Caught Up</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        No pending organizer applications to review.
      </ThemedText>
    </View>
  );
}

export default function AdminApprovalScreen() {
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { data: applications, isLoading, refetch, isRefetching } = usePendingApplications();

  const renderItem = useCallback(
    ({ item }: { item: OrganizerApplication }) => <ApplicationCard application={item} />,
    []
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={applications || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.primary} progressViewOffset={headerHeight} />
        }
        ListEmptyComponent={EmptyState}
        showsVerticalScrollIndicator={false}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.lg,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardInfo: {
    flex: 1,
  },
  centerName: {
    ...Typography.subheading,
  },
  location: {
    ...Typography.caption,
    marginTop: 2,
  },
  date: {
    ...Typography.caption,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    ...Typography.caption,
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  denyButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  denyText: {
    ...Typography.button,
  },
  approveButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  approveText: {
    ...Typography.button,
    color: "#fff",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["3xl"],
    paddingTop: Spacing["5xl"],
  },
  emptyTitle: {
    ...Typography.heading,
    textAlign: "center",
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    ...Typography.body,
    textAlign: "center",
  },
});
