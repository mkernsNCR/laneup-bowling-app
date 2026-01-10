import React, { useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable } from "react-native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useNotifications, useMarkNotificationRead } from "@/lib/api";
import type { Notification } from "@/lib/types";

function NotificationCard({ notification }: { notification: Notification }) {
  const { theme } = useTheme();
  const markReadMutation = useMarkNotificationRead();

  const handlePress = () => {
    if (!notification.read) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      markReadMutation.mutate(notification.id);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "application_approved": return "check-circle";
      case "application_denied": return "x-circle";
      case "new_registration": return "user-plus";
      default: return "bell";
    }
  };

  const getIconColor = (type: string) => {
    switch (type) {
      case "application_approved": return theme.success;
      case "application_denied": return theme.error;
      case "new_registration": return theme.info;
      default: return theme.primary;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  return (
    <Pressable onPress={handlePress}>
      <View style={[
        styles.card,
        { backgroundColor: notification.read ? theme.backgroundSecondary : theme.badgeBackground },
        Shadows.card
      ]}>
        <View style={[styles.iconContainer, { backgroundColor: getIconColor(notification.type) + "20" }]}>
          <Feather name={getIcon(notification.type) as any} size={20} color={getIconColor(notification.type)} />
        </View>
        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText style={[styles.title, !notification.read && { fontWeight: "700" }]}>
              {notification.title}
            </ThemedText>
            <ThemedText style={[styles.time, { color: theme.textSecondary }]}>
              {formatDate(notification.createdAt)}
            </ThemedText>
          </View>
          <ThemedText style={[styles.message, { color: theme.textSecondary }]} numberOfLines={2}>
            {notification.message}
          </ThemedText>
        </View>
        {!notification.read ? (
          <View style={[styles.unreadDot, { backgroundColor: theme.primary }]} />
        ) : null}
      </View>
    </Pressable>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Feather name="bell-off" size={64} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Notifications</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        You're all caught up! Check back later for updates.
      </ThemedText>
    </View>
  );
}

export default function NotificationsScreen() {
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { data: notifications, isLoading, refetch, isRefetching } = useNotifications();

  const renderItem = useCallback(
    ({ item }: { item: Notification }) => <NotificationCard notification={item} />,
    []
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={notifications || []}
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
    gap: Spacing.md,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  title: {
    flex: 1,
    ...Typography.subheading,
  },
  time: {
    ...Typography.caption,
  },
  message: {
    ...Typography.body,
    marginTop: Spacing.xs,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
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
