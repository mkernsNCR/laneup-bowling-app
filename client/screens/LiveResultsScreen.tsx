import React, { useState } from "react";
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator, ScrollView } from "react-native";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Typography, Shadows } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournamentEvents, useEventStandings, useEventScores, useEventEntries } from "@/lib/api";
import type { TournamentEvent, EventStanding, GameScore } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RouteProps = RouteProp<RootStackParamList, "LiveResults">;

function EventTab({ event, selected, onPress }: { event: TournamentEvent; selected: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onPress}>
      <View style={[
        styles.eventTab,
        { backgroundColor: selected ? theme.primary : theme.backgroundSecondary, borderColor: selected ? theme.primary : theme.border }
      ]}>
        <ThemedText style={[styles.eventTabText, { color: selected ? "#fff" : theme.text }]}>
          {event.name}
        </ThemedText>
      </View>
    </Pressable>
  );
}

interface StandingRowProps {
  standing: EventStanding;
  scores: GameScore[];
  gamesCount: number;
}

function StandingRow({ standing, scores, gamesCount }: StandingRowProps) {
  const { theme } = useTheme();
  const bowlerName = standing.registration?.bowlerName || "Unknown";

  const getMedalColor = (pos: number) => {
    if (pos === 1) return "#FFD700";
    if (pos === 2) return "#C0C0C0";
    if (pos === 3) return "#CD7F32";
    return null;
  };

  const medalColor = getMedalColor(standing.position);

  return (
    <View style={[styles.standingRow, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={[styles.positionContainer, medalColor ? { backgroundColor: medalColor + "30" } : null]}>
        {medalColor ? (
          <Feather name="award" size={18} color={medalColor} />
        ) : (
          <ThemedText style={[styles.positionText, { color: theme.textSecondary }]}>{standing.position}</ThemedText>
        )}
      </View>

      <View style={styles.standingInfo}>
        <ThemedText style={styles.bowlerName} numberOfLines={1}>{bowlerName}</ThemedText>
        <View style={styles.scoresRow}>
          {Array.from({ length: gamesCount }, (_, i) => {
            const score = scores.find(s => s.gameNumber === i + 1);
            return (
              <View key={i} style={[styles.scoreCell, { backgroundColor: theme.backgroundTertiary }]}>
                <ThemedText style={[styles.scoreCellText, { color: score?.scratchScore != null ? theme.text : theme.textSecondary }]}>
                  {score?.scratchScore ?? "-"}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.totalsContainer}>
        <View style={styles.totalRow}>
          <ThemedText style={[styles.totalLabel, { color: theme.textSecondary }]}>Scratch</ThemedText>
          <ThemedText style={styles.totalValue}>{standing.scratchTotal}</ThemedText>
        </View>
        <View style={styles.totalRow}>
          <ThemedText style={[styles.totalLabel, { color: theme.textSecondary }]}>+HDCP</ThemedText>
          <ThemedText style={styles.totalValue}>{standing.handicapTotal}</ThemedText>
        </View>
        <View style={[styles.totalRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border, paddingTop: 4 }]}>
          <ThemedText style={[styles.totalLabel, { color: theme.primary, fontWeight: "700" }]}>Total</ThemedText>
          <ThemedText style={[styles.totalValue, { color: theme.primary, fontWeight: "700" }]}>{standing.grandTotal}</ThemedText>
        </View>
        {standing.prizeAmount ? (
          <View style={[styles.prizeRow, { backgroundColor: theme.success + "20" }]}>
            <ThemedText style={[styles.prizeText, { color: theme.success }]}>${standing.prizeAmount}</ThemedText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function LiveResultsScreen() {
  const route = useRoute<RouteProps>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { tournamentId, tournamentName } = route.params;
  const { data: events, isLoading: eventsLoading } = useTournamentEvents(tournamentId);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const effectiveEventId = selectedEventId || (events?.[0]?.id ?? "");
  const selectedEvent = events?.find(e => e.id === effectiveEventId);

  const { data: standings, isLoading: standingsLoading } = useEventStandings(effectiveEventId);
  const { data: scores } = useEventScores(effectiveEventId);
  const { data: entries } = useEventEntries(effectiveEventId);

  if (eventsLoading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  if (!events || events.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <View style={[styles.emptyContainer, { paddingTop: headerHeight + Spacing["3xl"] }]}>
          <Feather name="clipboard" size={48} color={theme.textSecondary} />
          <ThemedText style={[styles.emptyTitle, { color: theme.textSecondary }]}>No Results Available</ThemedText>
          <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            Results will be posted here once the tournament begins scoring.
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  const standingsWithRegistration = (standings || []).map(s => {
    const entry = entries?.find(e => e.id === s.entryId);
    return {
      ...s,
      entry,
      registration: entry?.registration,
    };
  });

  const gamesCount = selectedEvent?.gamesCount || 4;

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: headerHeight + Spacing.md }]}>
        <ThemedText style={styles.tournamentName} numberOfLines={1}>{tournamentName}</ThemedText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.eventTabs}>
          {events.map((event) => (
            <EventTab
              key={event.id}
              event={event}
              selected={event.id === effectiveEventId}
              onPress={() => setSelectedEventId(event.id)}
            />
          ))}
        </ScrollView>
      </View>

      {standingsLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : standingsWithRegistration.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="users" size={40} color={theme.textSecondary} />
          <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
            No scores entered yet for this event.
          </ThemedText>
        </View>
      ) : (
        <FlatList
          data={standingsWithRegistration}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <StandingRow
              standing={item}
              scores={scores?.filter(s => s.entryId === item.entryId) || []}
              gamesCount={gamesCount}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: insets.bottom + Spacing.xl },
          ]}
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
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  tournamentName: {
    ...Typography.subheading,
    marginBottom: Spacing.md,
  },
  eventTabs: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  eventTab: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  eventTabText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  standingRow: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  positionContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  positionText: {
    ...Typography.body,
    fontWeight: "700",
  },
  standingInfo: {
    flex: 1,
  },
  bowlerName: {
    ...Typography.body,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  scoresRow: {
    flexDirection: "row",
    gap: 4,
  },
  scoreCell: {
    minWidth: 32,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
    alignItems: "center",
  },
  scoreCellText: {
    ...Typography.caption,
    fontWeight: "500",
  },
  totalsContainer: {
    alignItems: "flex-end",
    justifyContent: "center",
    minWidth: 70,
  },
  totalRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  totalLabel: {
    ...Typography.caption,
    fontSize: 10,
  },
  totalValue: {
    ...Typography.caption,
    fontWeight: "600",
    minWidth: 32,
    textAlign: "right",
  },
  prizeRow: {
    marginTop: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  prizeText: {
    ...Typography.caption,
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    ...Typography.subheading,
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  emptySubtitle: {
    ...Typography.body,
    marginTop: Spacing.sm,
    textAlign: "center",
  },
});
