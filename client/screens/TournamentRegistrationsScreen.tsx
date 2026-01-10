import React, { useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournamentRegistrations } from "@/lib/api";
import type { Registration } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RegistrationsRouteProp = RouteProp<RootStackParamList, "TournamentRegistrations">;

function RegistrationCard({ registration, index }: { registration: Registration; index: number }) {
  const { theme } = useTheme();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "registered": return theme.success;
      case "interested": return theme.info;
      case "cancelled": return theme.error;
      default: return theme.textSecondary;
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
      <View style={styles.cardHeader}>
        <View style={[styles.numberBadge, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.numberText}>{index + 1}</ThemedText>
        </View>
        <View style={styles.cardInfo}>
          <ThemedText style={styles.name}>{registration.bowlerName}</ThemedText>
          <ThemedText style={[styles.email, { color: theme.textSecondary }]}>{registration.email}</ThemedText>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(registration.status) + "20" }]}>
          <ThemedText style={[styles.statusText, { color: getStatusColor(registration.status) }]}>
            {registration.status.charAt(0).toUpperCase() + registration.status.slice(1)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.details}>
        {registration.phone ? (
          <View style={styles.detailRow}>
            <Feather name="phone" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{registration.phone}</ThemedText>
          </View>
        ) : null}
        {registration.division ? (
          <View style={styles.detailRow}>
            <Feather name="target" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{registration.division}</ThemedText>
          </View>
        ) : null}
        {registration.average ? (
          <View style={styles.detailRow}>
            <Feather name="bar-chart-2" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
              Avg: {registration.average} {registration.handicap ? `| Hdcp: ${registration.handicap}` : ""}
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Feather name="clock" size={14} color={theme.textSecondary} />
          <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{formatDate(registration.createdAt)}</ThemedText>
        </View>
      </View>

      {registration.notes ? (
        <View style={[styles.notesBox, { backgroundColor: theme.backgroundTertiary }]}>
          <ThemedText style={[styles.notesText, { color: theme.textSecondary }]}>{registration.notes}</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Feather name="users" size={64} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Registrations Yet</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        Registrations will appear here once bowlers sign up for this tournament.
      </ThemedText>
    </View>
  );
}

export default function TournamentRegistrationsScreen() {
  const route = useRoute<RegistrationsRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { data: registrations, isLoading, refetch, isRefetching } = useTournamentRegistrations(route.params.tournamentId);

  const renderItem = useCallback(
    ({ item, index }: { item: Registration; index: number }) => <RegistrationCard registration={item} index={index} />,
    []
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={registrations || []}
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
        ListHeaderComponent={
          (registrations?.length || 0) > 0 ? (
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
              <ThemedText style={styles.summaryTitle}>{route.params.tournamentName}</ThemedText>
              <ThemedText style={[styles.summaryCount, { color: theme.primary }]}>
                {registrations?.length || 0} {registrations?.length === 1 ? "Registration" : "Registrations"}
              </ThemedText>
            </View>
          ) : null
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
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  summaryTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  summaryCount: {
    ...Typography.heading,
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  numberText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  cardInfo: {
    flex: 1,
  },
  name: {
    ...Typography.subheading,
  },
  email: {
    ...Typography.caption,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  statusText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  details: {
    gap: Spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    ...Typography.caption,
  },
  notesBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  notesText: {
    ...Typography.body,
    fontStyle: "italic",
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
