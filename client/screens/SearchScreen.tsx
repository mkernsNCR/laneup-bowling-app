import React, { useState, useCallback } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable, TextInput, Animated, Modal } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournaments } from "@/lib/api";
import type { Tournament, TournamentFilters } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import emptySearchImage from "../../assets/images/empty-search.png";
import defaultTournamentPlaceholder from "../../assets/images/default-tournament-placeholder.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

function SearchResult({ tournament }: { tournament: Tournament }) {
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
    navigation.navigate("TournamentDetail", { id: tournament.id });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatFee = (fee: string | null) => {
    if (!fee) return "Free";
    return `$${parseFloat(fee).toFixed(0)}`;
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable onPress={handlePress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        <View style={[styles.resultCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Image
            source={tournament.flyerImageUrl || defaultTournamentPlaceholder}
            style={styles.resultImage}
            contentFit="cover"
          />
          <View style={styles.resultContent}>
            <ThemedText style={styles.resultName} numberOfLines={2}>{tournament.name}</ThemedText>
            <View style={styles.resultMeta}>
              <ThemedText style={[styles.resultDate, { color: theme.textSecondary }]}>
                {formatDate(tournament.startDate)}
              </ThemedText>
              <View style={[styles.resultBadge, { backgroundColor: theme.badgeBackground }]}>
                <ThemedText style={[styles.resultFee, { color: theme.badgeText }]}>
                  {formatFee(tournament.entryFee)}
                </ThemedText>
              </View>
            </View>
            {tournament.venue ? (
              <ThemedText style={[styles.resultVenue, { color: theme.textSecondary }]} numberOfLines={1}>
                {tournament.venue.name}
              </ThemedText>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { theme } = useTheme();

  return (
    <Pressable onPress={onPress}>
      <View style={[
        styles.chip,
        { backgroundColor: active ? theme.primary : theme.backgroundSecondary, borderColor: theme.border }
      ]}>
        <ThemedText style={[styles.chipText, { color: active ? "#fff" : theme.text }]}>{label}</ThemedText>
      </View>
    </Pressable>
  );
}

function EmptyState({ hasSearch }: { hasSearch: boolean }) {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Image source={emptySearchImage} style={styles.emptyImage} contentFit="contain" />
      <ThemedText style={styles.emptyTitle}>
        {hasSearch ? "No Results Found" : "Search Tournaments"}
      </ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        {hasSearch
          ? "Try adjusting your search or filters."
          : "Find bowling tournaments by name, location, or date."}
      </ThemedText>
    </View>
  );
}

export default function SearchScreen() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<TournamentFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [activeFormat, setActiveFormat] = useState<string | null>(null);

  const appliedFilters = { ...filters, search: search || undefined, format: activeFormat || undefined };
  const { data: tournaments, isLoading, refetch, isRefetching } = useTournaments(appliedFilters);

  const handleFormatPress = (format: string) => {
    Haptics.selectionAsync();
    setActiveFormat(activeFormat === format ? null : format);
  };

  const renderItem = useCallback(
    ({ item }: { item: Tournament }) => <SearchResult tournament={item} />,
    []
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.searchContainer, { paddingTop: headerHeight + Spacing.lg }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.backgroundSecondary }]}>
          <Feather name="search" size={20} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search tournaments..."
            placeholderTextColor={theme.textSecondary}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 ? (
            <Pressable onPress={() => setSearch("")}>
              <Feather name="x" size={20} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <View style={styles.filters}>
          <FilterChip label="Scratch" active={activeFormat === "scratch"} onPress={() => handleFormatPress("scratch")} />
          <FilterChip label="Handicap" active={activeFormat === "handicap"} onPress={() => handleFormatPress("handicap")} />
          <FilterChip label="Mixed" active={activeFormat === "mixed"} onPress={() => handleFormatPress("mixed")} />
        </View>
      </View>

      <FlatList
        data={tournaments || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: tabBarHeight + Spacing.xl }]}
        scrollIndicatorInsets={{ bottom: tabBarHeight }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.primary} />
        }
        ListEmptyComponent={<EmptyState hasSearch={!!search || !!activeFormat} />}
        showsVerticalScrollIndicator={false}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    height: 48,
    borderRadius: BorderRadius.sm,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
  },
  filters: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  chipText: {
    ...Typography.caption,
    fontWeight: "500",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  resultCard: {
    flexDirection: "row",
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
  },
  resultImage: {
    width: 100,
    height: 100,
  },
  resultContent: {
    flex: 1,
    padding: Spacing.md,
    justifyContent: "center",
  },
  resultName: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  resultMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  resultDate: {
    ...Typography.caption,
  },
  resultBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  resultFee: {
    ...Typography.caption,
    fontWeight: "600",
  },
  resultVenue: {
    ...Typography.caption,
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
