import React, { useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable, Animated, ActivityIndicator } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useOrganizerTournaments } from "@/lib/api";
import type { Tournament } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import emptyMyTournamentsImage from "../../assets/images/empty-my-tournaments.png";
import defaultTournamentPlaceholder from "../../assets/images/default-tournament-placeholder.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function TournamentRow({ tournament }: { tournament: Tournament }) {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.98, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EditTournament", { id: tournament.id });
  };

  const handleViewRegistrations = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("TournamentRegistrations", { tournamentId: tournament.id, tournamentName: tournament.name });
  };

  const handleManageScoring = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("EventManagement", { tournamentId: tournament.id, tournamentName: tournament.name });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published": return theme.success;
      case "draft": return theme.warning;
      case "cancelled": return theme.error;
      case "completed": return theme.textSecondary;
      default: return theme.textSecondary;
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable onPress={handlePress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <View style={[styles.row, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Image
            source={tournament.flyerImageUrl || defaultTournamentPlaceholder}
            style={styles.rowImage}
            contentFit="cover"
          />
          <View style={styles.rowContent}>
            <View style={styles.rowHeader}>
              <ThemedText style={styles.rowName} numberOfLines={1}>{tournament.name}</ThemedText>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(tournament.status) + "20" }]}>
                <ThemedText style={[styles.statusText, { color: getStatusColor(tournament.status) }]}>
                  {tournament.status.charAt(0).toUpperCase() + tournament.status.slice(1)}
                </ThemedText>
              </View>
            </View>
            <ThemedText style={[styles.rowDate, { color: theme.textSecondary }]}>
              {formatDate(tournament.startDate)}
            </ThemedText>
            <View style={styles.rowStats}>
              <View style={styles.statItem}>
                <Feather name="users" size={14} color={theme.textSecondary} />
                <ThemedText style={[styles.statText, { color: theme.textSecondary }]}>
                  {tournament.registrationCount || 0} registered
                </ThemedText>
              </View>
              <View style={styles.actionLinks}>
                <Pressable onPress={handleViewRegistrations} hitSlop={8}>
                  <ThemedText style={[styles.viewLink, { color: theme.primary }]}>Entries</ThemedText>
                </Pressable>
                <Pressable onPress={handleManageScoring} hitSlop={8}>
                  <ThemedText style={[styles.viewLink, { color: theme.primary }]}>Scores</ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function EmptyState() {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Image source={emptyMyTournamentsImage} style={styles.emptyImage} contentFit="contain" />
      <ThemedText style={styles.emptyTitle}>No Tournaments Yet</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        Create your first tournament to start accepting registrations.
      </ThemedText>
      <Button
        title="Create Tournament"
        onPress={() => navigation.navigate("CreateTournament")}
        style={{ marginTop: Spacing.xl }}
      />
    </View>
  );
}

export default function OrganizerDashboardScreen() {
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { data: tournaments, isLoading, refetch, isRefetching } = useOrganizerTournaments();

  const renderItem = useCallback(
    ({ item }: { item: Tournament }) => <TournamentRow tournament={item} />,
    []
  );

  if (isLoading && !tournaments) {
    return (
      <ThemedView style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={tournaments || []}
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

      {(tournaments?.length || 0) > 0 ? (
        <View style={[styles.fabContainer, { bottom: insets.bottom + Spacing.xl }]}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              navigation.navigate("CreateTournament");
            }}
            style={({ pressed }) => [styles.fab, { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 }, Shadows.fab]}
          >
            <Feather name="plus" size={28} color="#fff" />
          </Pressable>
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  row: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  rowImage: {
    width: 100,
    height: 100,
  },
  rowContent: {
    flex: 1,
    padding: Spacing.md,
    justifyContent: "center",
  },
  rowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: Spacing.sm,
  },
  rowName: {
    flex: 1,
    ...Typography.subheading,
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
  rowDate: {
    ...Typography.caption,
    marginTop: Spacing.xs,
  },
  rowStats: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.sm,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  statText: {
    ...Typography.caption,
  },
  viewLink: {
    ...Typography.caption,
    fontWeight: "600",
  },
  actionLinks: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["3xl"],
    paddingTop: Spacing["5xl"],
  },
  emptyImage: {
    width: 180,
    height: 180,
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    ...Typography.heading,
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    ...Typography.body,
    textAlign: "center",
  },
  fabContainer: {
    position: "absolute",
    right: Spacing.lg,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
});
