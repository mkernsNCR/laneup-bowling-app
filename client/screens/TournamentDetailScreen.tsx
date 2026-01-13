import React, { useState } from "react";
import { View, StyleSheet, ScrollView, Pressable, Linking, Platform, Alert, ActivityIndicator } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournament, useToggleFavorite, useFavorites, useHandicapPolicy } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import defaultTournamentPlaceholder from "../../assets/images/default-tournament-placeholder.png";
import organizerBadge from "../../assets/images/organizer-badge.png";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type DetailRouteProp = RouteProp<RootStackParamList, "TournamentDetail">;

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  const { theme } = useTheme();

  return (
    <View style={styles.infoRow}>
      <Feather name={icon as any} size={18} color={theme.textSecondary} />
      <View style={styles.infoContent}>
        <ThemedText style={[styles.infoLabel, { color: theme.textSecondary }]}>{label}</ThemedText>
        <ThemedText style={styles.infoValue}>{value}</ThemedText>
      </View>
    </View>
  );
}

export default function TournamentDetailScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<DetailRouteProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();

  const { data, isLoading } = useTournament(route.params.id);
  const { data: favorites } = useFavorites();
  const toggleFavorite = useToggleFavorite();
  const { data: handicapData } = useHandicapPolicy(route.params.id);

  const tournament = data?.tournament;
  const handicapPolicy = handicapData?.policy;
  const showHandicapInfo = tournament && (tournament.format === "handicap" || tournament.format === "mixed") && handicapPolicy;
  const isFavorited = favorites?.some((f) => f.id === tournament?.id) || false;

  const handleFavorite = () => {
    if (!isAuthenticated) {
      navigation.navigate("Auth");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleFavorite.mutate({ tournamentId: tournament!.id, isFavorited });
  };

  const handleRegister = () => {
    if (!tournament) return;

    if (tournament.registrationType === "external" && tournament.externalLink) {
      Linking.openURL(tournament.externalLink);
    } else {
      if (!isAuthenticated) {
        Alert.alert("Sign In Required", "Please sign in to register for tournaments.", [
          { text: "Cancel", style: "cancel" },
          { text: "Sign In", onPress: () => navigation.navigate("Auth") },
        ]);
        return;
      }
      navigation.navigate("Registration", { tournamentId: tournament.id, tournamentName: tournament.name });
    }
  };

  const handleOpenMap = () => {
    if (!tournament?.venue) return;

    const { latitude, longitude, name, address, city, state } = tournament.venue;
    const label = encodeURIComponent(`${name}, ${address}, ${city}, ${state}`);

    if (latitude && longitude) {
      const url = Platform.select({
        ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
        android: `geo:${latitude},${longitude}?q=${label}`,
        default: `https://maps.google.com/?q=${latitude},${longitude}`,
      });
      Linking.openURL(url);
    } else {
      const searchQuery = encodeURIComponent(`${name}, ${address}, ${city}, ${state}`);
      Linking.openURL(`https://maps.google.com/?q=${searchQuery}`);
    }
  };

  const handleViewResults = () => {
    if (!tournament) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("LiveResults", { tournamentId: tournament.id, tournamentName: tournament.name });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  };

  if (isLoading || !tournament) {
    return (
      <ThemedView style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        scrollIndicatorInsets={{ bottom: insets.bottom + 60 }}
        showsVerticalScrollIndicator={false}
      >
        <Image
          source={tournament.flyerImageUrl || defaultTournamentPlaceholder}
          style={styles.heroImage}
          contentFit="cover"
        />

        <View style={styles.content}>
          <View style={styles.header}>
            <ThemedText style={styles.title}>{tournament.name}</ThemedText>
            <Pressable onPress={handleFavorite} hitSlop={8}>
              <Feather
                name={isFavorited ? "heart" : "heart"}
                size={26}
                color={isFavorited ? theme.primary : theme.textSecondary}
                style={{ opacity: toggleFavorite.isPending ? 0.5 : 1 }}
              />
            </Pressable>
          </View>

          <View style={[styles.feeBadge, { backgroundColor: theme.badgeBackground }]}>
            <ThemedText style={[styles.feeText, { color: theme.badgeText }]}>
              {tournament.entryFee ? `$${parseFloat(tournament.entryFee).toFixed(0)} Entry` : "Free Entry"}
            </ThemedText>
          </View>

          <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
            <ThemedText style={styles.sectionTitle}>Details</ThemedText>
            <InfoRow icon="calendar" label="Date" value={formatDate(tournament.startDate)} />
            <InfoRow icon="clock" label="Time" value={formatTime(tournament.startDate)} />
            <InfoRow icon="target" label="Format" value={tournament.format.charAt(0).toUpperCase() + tournament.format.slice(1)} />
            {tournament.divisions ? (
              <InfoRow icon="layers" label="Divisions" value={tournament.divisions} />
            ) : null}
            {tournament.prizeFund ? (
              <InfoRow icon="award" label="Prize Fund" value={tournament.prizeFund} />
            ) : null}
            {data.registrationCount !== undefined ? (
              <InfoRow icon="users" label="Registered" value={`${data.registrationCount} bowlers`} />
            ) : null}
          </View>

          {showHandicapInfo ? (
            <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
              <ThemedText style={styles.sectionTitle}>Handicap Policy</ThemedText>
              <View style={styles.handicapGrid}>
                <View style={styles.handicapItem}>
                  <ThemedText style={[styles.handicapLabel, { color: theme.textSecondary }]}>Base Score</ThemedText>
                  <ThemedText style={styles.handicapValue}>{handicapPolicy.baseScore}</ThemedText>
                </View>
                <View style={styles.handicapItem}>
                  <ThemedText style={[styles.handicapLabel, { color: theme.textSecondary }]}>Percentage</ThemedText>
                  <ThemedText style={styles.handicapValue}>{(parseFloat(handicapPolicy.percent) * 100).toFixed(0)}%</ThemedText>
                </View>
                <View style={styles.handicapItem}>
                  <ThemedText style={[styles.handicapLabel, { color: theme.textSecondary }]}>Max Handicap</ThemedText>
                  <ThemedText style={styles.handicapValue}>{handicapPolicy.maxHandicap ?? "None"}</ThemedText>
                </View>
                <View style={styles.handicapItem}>
                  <ThemedText style={[styles.handicapLabel, { color: theme.textSecondary }]}>Rounding</ThemedText>
                  <ThemedText style={styles.handicapValue}>
                    {handicapPolicy.roundingMode === "floor" ? "Down" : handicapPolicy.roundingMode === "ceil" ? "Up" : "Standard"}
                  </ThemedText>
                </View>
              </View>
              <ThemedText style={[styles.handicapNote, { color: theme.textSecondary }]}>
                {handicapPolicy.scratchIfNoAverage 
                  ? "Bowlers without a qualifying average will bowl scratch." 
                  : "All bowlers must have a qualifying average to participate."}
              </ThemedText>
            </View>
          ) : null}

          {tournament.venue ? (
            <Pressable onPress={handleOpenMap}>
              <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
                <View style={styles.venueHeader}>
                  <ThemedText style={styles.sectionTitle}>Venue</ThemedText>
                  <Feather name="external-link" size={18} color={theme.primary} />
                </View>
                <ThemedText style={styles.venueName}>{tournament.venue.name}</ThemedText>
                <ThemedText style={[styles.venueAddress, { color: theme.textSecondary }]}>
                  {tournament.venue.address}
                </ThemedText>
                <ThemedText style={[styles.venueAddress, { color: theme.textSecondary }]}>
                  {tournament.venue.city}, {tournament.venue.state} {tournament.venue.zip}
                </ThemedText>
              </View>
            </Pressable>
          ) : null}

          {tournament.description ? (
            <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
              <ThemedText style={styles.sectionTitle}>About</ThemedText>
              <ThemedText style={[styles.description, { color: theme.textSecondary }]}>
                {tournament.description}
              </ThemedText>
            </View>
          ) : null}

          {tournament.organizer ? (
            <View style={[styles.section, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
              <ThemedText style={styles.sectionTitle}>Organizer</ThemedText>
              <View style={styles.organizerRow}>
                <View style={styles.organizerInfo}>
                  <View style={styles.organizerNameRow}>
                    <ThemedText style={styles.organizerName}>
                      {tournament.organizer.bowlingCenterName || "Tournament Organizer"}
                    </ThemedText>
                    {tournament.organizer.verifiedAt ? (
                      <Image source={organizerBadge} style={styles.organizerBadge} contentFit="contain" />
                    ) : null}
                  </View>
                  {tournament.organizer.bowlingCenterLocation ? (
                    <ThemedText style={[styles.organizerLocation, { color: theme.textSecondary }]}>
                      {tournament.organizer.bowlingCenterLocation}
                    </ThemedText>
                  ) : null}
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.ctaContainer, { paddingBottom: insets.bottom + Spacing.md, backgroundColor: theme.backgroundRoot }]}>
        <View style={styles.ctaButtonRow}>
          <Button
            title="Results"
            variant="secondary"
            onPress={handleViewResults}
            style={styles.ctaResultsBtn}
          />
          <Button
            title={tournament.registrationType === "external" ? "View Registration" : "Register Now"}
            onPress={handleRegister}
            style={styles.ctaRegisterBtn}
          />
        </View>
      </View>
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
  scrollContent: {
    paddingBottom: Spacing["5xl"],
  },
  heroImage: {
    width: "100%",
    height: 240,
  },
  content: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  title: {
    flex: 1,
    ...Typography.title,
  },
  feeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  feeText: {
    ...Typography.subheading,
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
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    ...Typography.caption,
  },
  infoValue: {
    ...Typography.body,
    marginTop: 2,
  },
  venueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  venueName: {
    ...Typography.body,
    fontWeight: "600",
  },
  venueAddress: {
    ...Typography.caption,
  },
  description: {
    ...Typography.body,
  },
  organizerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  organizerInfo: {
    flex: 1,
  },
  organizerNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  organizerName: {
    ...Typography.body,
    fontWeight: "600",
  },
  organizerBadge: {
    width: 18,
    height: 18,
  },
  organizerLocation: {
    ...Typography.caption,
    marginTop: 2,
  },
  ctaContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    ...Shadows.button,
  },
  ctaButtonRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  ctaResultsBtn: {
    width: 100,
  },
  ctaRegisterBtn: {
    flex: 1,
  },
  handicapGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  handicapItem: {
    width: "45%",
  },
  handicapLabel: {
    ...Typography.caption,
    fontSize: 12,
  },
  handicapValue: {
    ...Typography.body,
    fontWeight: "600",
    marginTop: 2,
  },
  handicapNote: {
    ...Typography.caption,
    marginTop: Spacing.sm,
    fontStyle: "italic",
  },
});
