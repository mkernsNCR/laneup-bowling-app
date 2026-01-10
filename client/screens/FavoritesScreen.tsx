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
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useFavorites, useToggleFavorite } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Tournament } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import emptyFavoritesImage from "../../assets/images/empty-favorites.png";
import defaultTournamentPlaceholder from "../../assets/images/default-tournament-placeholder.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function FavoriteCard({ tournament }: { tournament: Tournament }) {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const toggleFavorite = useToggleFavorite();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.98, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }).start();
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("TournamentDetail", { id: tournament.id });
  };

  const handleRemove = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleFavorite.mutate({ tournamentId: tournament.id, isFavorited: true });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable onPress={handlePress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Image
            source={tournament.flyerImageUrl || defaultTournamentPlaceholder}
            style={styles.cardImage}
            contentFit="cover"
          />
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <ThemedText style={styles.cardName} numberOfLines={2}>{tournament.name}</ThemedText>
              <Pressable onPress={handleRemove} hitSlop={8}>
                <Feather name="heart" size={22} color={theme.primary} style={{ opacity: toggleFavorite.isPending ? 0.5 : 1 }} />
              </Pressable>
            </View>
            <ThemedText style={[styles.cardDate, { color: theme.textSecondary }]}>
              {formatDate(tournament.startDate)}
            </ThemedText>
            {tournament.venue ? (
              <View style={styles.venueRow}>
                <Feather name="map-pin" size={14} color={theme.textSecondary} />
                <ThemedText style={[styles.cardVenue, { color: theme.textSecondary }]} numberOfLines={1}>
                  {tournament.venue.name}, {tournament.venue.city}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function EmptyState({ isAuthenticated }: { isAuthenticated: boolean }) {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Image source={emptyFavoritesImage} style={styles.emptyImage} contentFit="contain" />
      <ThemedText style={styles.emptyTitle}>No Favorites Yet</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        {isAuthenticated
          ? "Save tournaments you're interested in to find them easily later."
          : "Sign in to save your favorite tournaments."}
      </ThemedText>
      {!isAuthenticated ? (
        <Button
          title="Sign In"
          onPress={() => navigation.navigate("Auth")}
          style={{ marginTop: Spacing.xl }}
        />
      ) : null}
    </View>
  );
}

export default function FavoritesScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { data: favorites, isLoading, refetch, isRefetching } = useFavorites();

  const renderItem = useCallback(
    ({ item }: { item: Tournament }) => <FavoriteCard tournament={item} />,
    []
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={favorites || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: tabBarHeight + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: tabBarHeight }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.primary} progressViewOffset={headerHeight} />
        }
        ListEmptyComponent={<EmptyState isAuthenticated={isAuthenticated} />}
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
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    overflow: "hidden",
  },
  cardImage: {
    width: 120,
    height: 120,
  },
  cardContent: {
    flex: 1,
    padding: Spacing.md,
    justifyContent: "center",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  cardName: {
    flex: 1,
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  cardDate: {
    ...Typography.caption,
    marginBottom: Spacing.xs,
  },
  venueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  cardVenue: {
    ...Typography.caption,
    flex: 1,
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
});
