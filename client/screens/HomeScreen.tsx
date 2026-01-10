import React, { useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable, Animated } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Colors, Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournaments } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Tournament } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import emptyTournamentsImage from "../../assets/images/empty-tournaments.png";
import defaultTournamentPlaceholder from "../../assets/images/default-tournament-placeholder.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function TournamentCard({ tournament, index }: { tournament: Tournament; index: number }) {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      delay: index * 50,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("TournamentDetail", { id: tournament.id });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const formatFee = (fee: string | null) => {
    if (!fee) return "Free";
    return `$${parseFloat(fee).toFixed(0)}`;
  };

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ scale: scaleAnim }] }}>
      <Pressable onPress={handlePress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Image
            source={tournament.flyerImageUrl || defaultTournamentPlaceholder}
            style={styles.cardImage}
            contentFit="cover"
          />
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.tournamentName} numberOfLines={2}>
                {tournament.name}
              </ThemedText>
              <View style={[styles.feeBadge, { backgroundColor: theme.badgeBackground }]}>
                <ThemedText style={[styles.feeText, { color: theme.badgeText }]}>
                  {formatFee(tournament.entryFee)}
                </ThemedText>
              </View>
            </View>
            <View style={styles.cardDetails}>
              <View style={styles.detailRow}>
                <Feather name="calendar" size={14} color={theme.textSecondary} />
                <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
                  {formatDate(tournament.startDate)}
                </ThemedText>
              </View>
              {tournament.venue ? (
                <View style={styles.detailRow}>
                  <Feather name="map-pin" size={14} color={theme.textSecondary} />
                  <ThemedText style={[styles.detailText, { color: theme.textSecondary }]} numberOfLines={1}>
                    {tournament.venue.name}, {tournament.venue.city}
                  </ThemedText>
                </View>
              ) : null}
              <View style={styles.detailRow}>
                <Feather name="target" size={14} color={theme.textSecondary} />
                <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
                  {tournament.format.charAt(0).toUpperCase() + tournament.format.slice(1)}
                </ThemedText>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function LoadingSkeleton() {
  const { theme } = useTheme();
  const shimmerAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(shimmerAnim, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.skeletonList}>
      {[1, 2, 3].map((i) => (
        <Animated.View
          key={i}
          style={[styles.skeletonCard, { backgroundColor: theme.backgroundSecondary, opacity }]}
        >
          <View style={[styles.skeletonImage, { backgroundColor: theme.backgroundTertiary }]} />
          <View style={styles.skeletonContent}>
            <View style={[styles.skeletonTitle, { backgroundColor: theme.backgroundTertiary }]} />
            <View style={[styles.skeletonText, { backgroundColor: theme.backgroundTertiary }]} />
            <View style={[styles.skeletonText, { backgroundColor: theme.backgroundTertiary, width: "60%" }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

function EmptyState() {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  return (
    <View style={styles.emptyContainer}>
      <Image source={emptyTournamentsImage} style={styles.emptyImage} contentFit="contain" />
      <ThemedText style={styles.emptyTitle}>No Tournaments Yet</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        {isAuthenticated
          ? "Check back soon for upcoming bowling tournaments in your area."
          : "Sign in to discover tournaments near you."}
      </ThemedText>
    </View>
  );
}

export default function HomeScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { data: tournaments, isLoading, refetch, isRefetching } = useTournaments();

  const renderItem = useCallback(
    ({ item, index }: { item: Tournament; index: number }) => (
      <TournamentCard tournament={item} index={index} />
    ),
    []
  );

  return (
    <ThemedView style={styles.container}>
      {isLoading ? (
        <View style={{ paddingTop: headerHeight + Spacing.xl, paddingHorizontal: Spacing.lg }}>
          <LoadingSkeleton />
        </View>
      ) : (
        <FlatList
          data={tournaments || []}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.listContent,
            { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl },
          ]}
          scrollIndicatorInsets={{ bottom: tabBarHeight }}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={refetch}
              tintColor={theme.primary}
              progressViewOffset={headerHeight}
            />
          }
          ListEmptyComponent={EmptyState}
          showsVerticalScrollIndicator={false}
        />
      )}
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
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: 160,
  },
  cardContent: {
    padding: Spacing.lg,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  tournamentName: {
    flex: 1,
    ...Typography.heading,
  },
  feeBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
  },
  feeText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  cardDetails: {
    gap: Spacing.xs,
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
  skeletonList: {
    gap: Spacing.lg,
  },
  skeletonCard: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  skeletonImage: {
    width: "100%",
    height: 160,
  },
  skeletonContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  skeletonTitle: {
    height: 20,
    width: "70%",
    borderRadius: BorderRadius.xs,
  },
  skeletonText: {
    height: 14,
    width: "100%",
    borderRadius: BorderRadius.xs,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["3xl"],
    paddingTop: Spacing["5xl"],
  },
  emptyImage: {
    width: 200,
    height: 200,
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
});
