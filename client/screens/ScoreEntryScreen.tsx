import React, { useState, useCallback } from "react";
import { View, StyleSheet, FlatList, Pressable, TextInput, Alert, ActivityIndicator, Modal } from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Typography, Shadows } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import {
  useEventEntries, useEventScores, useTournamentRegistrations, useTournamentEvents,
  useCreateEventEntry, useSubmitScores, useEventStandings
} from "@/lib/api";
import type { EventEntry, GameScore } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RouteProps = RouteProp<RootStackParamList, "ScoreEntry">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

interface ScoreRowProps {
  entry: EventEntry;
  scores: GameScore[];
  gamesCount: number;
  onScoreChange: (entryId: string, gameNumber: number, score: number | null) => void;
  localScores: Map<string, (number | null)[]>;
}

function ScoreRow({ entry, scores, gamesCount, onScoreChange, localScores }: ScoreRowProps) {
  const { theme } = useTheme();
  const bowlerName = entry.registration?.bowlerName || "Unknown";
  const handicap = entry.handicapUsed || 0;

  const getLocalScore = (gameNum: number) => {
    const key = entry.id;
    const entryScores = localScores.get(key);
    if (entryScores && entryScores[gameNum - 1] !== undefined) {
      return entryScores[gameNum - 1];
    }
    const savedScore = scores.find(s => s.gameNumber === gameNum);
    return savedScore?.scratchScore ?? null;
  };

  const scratchTotal = Array.from({ length: gamesCount }, (_, i) => getLocalScore(i + 1) || 0).reduce((a, b) => a + b, 0);
  const handicapTotal = handicap * gamesCount;
  const grandTotal = scratchTotal + handicapTotal;

  return (
    <View style={[styles.scoreRow, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={styles.bowlerInfo}>
        <ThemedText style={styles.bowlerName} numberOfLines={1}>{bowlerName}</ThemedText>
        <ThemedText style={[styles.handicapText, { color: theme.textSecondary }]}>HDCP: {handicap}</ThemedText>
      </View>
      <View style={styles.gamesRow}>
        {Array.from({ length: gamesCount }, (_, i) => (
          <TextInput
            key={i}
            style={[styles.scoreInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
            value={getLocalScore(i + 1)?.toString() || ""}
            onChangeText={(text) => {
              const val = text ? parseInt(text) : null;
              onScoreChange(entry.id, i + 1, val);
            }}
            keyboardType="number-pad"
            maxLength={3}
            placeholder="-"
            placeholderTextColor={theme.textSecondary}
          />
        ))}
      </View>
      <View style={styles.totalsRow}>
        <View style={styles.totalItem}>
          <ThemedText style={[styles.totalLabel, { color: theme.textSecondary }]}>Scratch</ThemedText>
          <ThemedText style={styles.totalValue}>{scratchTotal}</ThemedText>
        </View>
        <View style={styles.totalItem}>
          <ThemedText style={[styles.totalLabel, { color: theme.textSecondary }]}>+HDCP</ThemedText>
          <ThemedText style={styles.totalValue}>{handicapTotal}</ThemedText>
        </View>
        <View style={styles.totalItem}>
          <ThemedText style={[styles.totalLabel, { color: theme.primary }]}>Total</ThemedText>
          <ThemedText style={[styles.totalValue, { color: theme.primary }]}>{grandTotal}</ThemedText>
        </View>
      </View>
    </View>
  );
}

export default function ScoreEntryScreen() {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { eventId, eventName, tournamentId } = route.params;

  const { data: events } = useTournamentEvents(tournamentId);
  const event = events?.find(e => e.id === eventId);
  const { data: entries, isLoading: entriesLoading } = useEventEntries(eventId);
  const { data: scores, isLoading: scoresLoading } = useEventScores(eventId);
  const { data: registrations } = useTournamentRegistrations(tournamentId);
  const { data: standings } = useEventStandings(eventId);

  const createEntryMutation = useCreateEventEntry(eventId);
  const submitScoresMutation = useSubmitScores(eventId);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRegistration, setSelectedRegistration] = useState<string>("");
  const [handicapInput, setHandicapInput] = useState("");
  const [localScores, setLocalScores] = useState<Map<string, (number | null)[]>>(new Map());
  const [hasChanges, setHasChanges] = useState(false);

  const gamesCount = event?.gamesCount || 4;

  const handleScoreChange = useCallback((entryId: string, gameNumber: number, score: number | null) => {
    setLocalScores(prev => {
      const newMap = new Map(prev);
      const existing = newMap.get(entryId) || Array(gamesCount).fill(null);
      existing[gameNumber - 1] = score;
      newMap.set(entryId, existing);
      return newMap;
    });
    setHasChanges(true);
  }, [gamesCount]);

  const handleAddEntry = async () => {
    if (!selectedRegistration) {
      Alert.alert("Error", "Please select a bowler");
      return;
    }

    try {
      await createEntryMutation.mutateAsync({
        registrationId: selectedRegistration,
        handicapUsed: handicapInput ? parseInt(handicapInput) : undefined,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowAddModal(false);
      setSelectedRegistration("");
      setHandicapInput("");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleSaveScores = async () => {
    if (!entries) return;

    try {
      for (const [entryId, gameScores] of localScores.entries()) {
        const scoresToSubmit = gameScores
          .map((score, idx) => ({ gameNumber: idx + 1, scratchScore: score }))
          .filter(s => s.scratchScore !== null);
        
        if (scoresToSubmit.length > 0) {
          await submitScoresMutation.mutateAsync({ entryId, scores: scoresToSubmit });
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setHasChanges(false);
      Alert.alert("Success", "Scores saved and standings updated!");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleManagePayouts = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    navigation.navigate("PayoutManagement", { eventId, eventName });
  };

  const availableRegistrations = registrations?.filter(
    r => !entries?.some(e => e.registrationId === r.id)
  ) || [];

  if (entriesLoading || scoresLoading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: headerHeight + Spacing.md, backgroundColor: theme.background }]}>
        <View style={styles.headerInfo}>
          <ThemedText style={styles.eventTitle}>{eventName}</ThemedText>
          <ThemedText style={[styles.eventSubtitle, { color: theme.textSecondary }]}>
            {entries?.length || 0} entries - {gamesCount} games
          </ThemedText>
        </View>
        <View style={styles.headerActions}>
          <Pressable onPress={handleManagePayouts} style={[styles.headerIconBtn, { backgroundColor: theme.backgroundSecondary }]}>
            <Feather name="dollar-sign" size={18} color={theme.success} />
          </Pressable>
          <Pressable onPress={() => setShowAddModal(true)} style={[styles.addBtn, { backgroundColor: theme.primary }]}>
            <Feather name="user-plus" size={18} color="#fff" />
          </Pressable>
          {hasChanges ? (
            <Button
              title={submitScoresMutation.isPending ? "" : "Save"}
              onPress={handleSaveScores}
              disabled={submitScoresMutation.isPending}
              style={styles.saveBtn}
            >
              {submitScoresMutation.isPending ? <ActivityIndicator color="#fff" size="small" /> : null}
            </Button>
          ) : null}
        </View>
      </View>

      <View style={styles.gamesHeader}>
        <View style={styles.bowlerHeaderSpace} />
        {Array.from({ length: gamesCount }, (_, i) => (
          <ThemedText key={i} style={[styles.gameHeader, { color: theme.textSecondary }]}>G{i + 1}</ThemedText>
        ))}
      </View>

      <FlatList
        data={entries || []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ScoreRow
            entry={item}
            scores={scores?.filter(s => s.entryId === item.id) || []}
            gamesCount={gamesCount}
            onScoreChange={handleScoreChange}
            localScores={localScores}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="users" size={48} color={theme.textSecondary} />
            <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
              No entries yet. Tap the + button to add bowlers to this event.
            </ThemedText>
          </View>
        }
      />

      <Modal visible={showAddModal} animationType="slide" transparent>
        <Pressable style={styles.modalOverlay} onPress={() => setShowAddModal(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: theme.backgroundSecondary }]} onPress={(e) => e.stopPropagation()}>
            <ThemedText style={styles.modalTitle}>Add Bowler to Event</ThemedText>

            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Select Bowler *</ThemedText>
              <View style={styles.bowlerList}>
                {availableRegistrations.length > 0 ? (
                  availableRegistrations.slice(0, 8).map((reg) => (
                    <Pressable
                      key={reg.id}
                      onPress={() => {
                        setSelectedRegistration(reg.id);
                        setHandicapInput(reg.handicap?.toString() || "");
                      }}
                      style={[
                        styles.bowlerOption,
                        { borderColor: selectedRegistration === reg.id ? theme.primary : theme.border },
                        selectedRegistration === reg.id && { backgroundColor: theme.primary + "20" },
                      ]}
                    >
                      <ThemedText numberOfLines={1}>{reg.bowlerName}</ThemedText>
                      <ThemedText style={[styles.avgText, { color: theme.textSecondary }]}>
                        Avg: {reg.average || "-"}
                      </ThemedText>
                    </Pressable>
                  ))
                ) : (
                  <ThemedText style={{ color: theme.textSecondary }}>All registered bowlers have been added</ThemedText>
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Handicap for this event</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                value={handicapInput}
                onChangeText={setHandicapInput}
                keyboardType="number-pad"
                placeholder="Enter handicap"
                placeholderTextColor={theme.textSecondary}
              />
            </View>

            <View style={styles.modalActions}>
              <Button title="Cancel" variant="secondary" onPress={() => setShowAddModal(false)} style={{ flex: 1 }} />
              <Button
                title={createEntryMutation.isPending ? "" : "Add"}
                onPress={handleAddEntry}
                disabled={createEntryMutation.isPending || !selectedRegistration}
                style={{ flex: 1 }}
              >
                {createEntryMutation.isPending ? <ActivityIndicator color="#fff" /> : null}
              </Button>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  headerInfo: {
    flex: 1,
  },
  eventTitle: {
    ...Typography.subheading,
  },
  eventSubtitle: {
    ...Typography.caption,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: "row",
    gap: Spacing.sm,
    alignItems: "center",
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  saveBtn: {
    paddingHorizontal: Spacing.lg,
    height: 36,
  },
  gamesHeader: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  bowlerHeaderSpace: {
    width: 100,
  },
  gameHeader: {
    flex: 1,
    textAlign: "center",
    ...Typography.caption,
    fontWeight: "600",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  scoreRow: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  bowlerInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  bowlerName: {
    ...Typography.body,
    fontWeight: "600",
    flex: 1,
  },
  handicapText: {
    ...Typography.caption,
  },
  gamesRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  scoreInput: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
  },
  totalsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: Spacing.lg,
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  totalItem: {
    alignItems: "center",
  },
  totalLabel: {
    ...Typography.caption,
    fontSize: 10,
  },
  totalValue: {
    ...Typography.body,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    ...Typography.body,
    textAlign: "center",
    marginTop: Spacing.lg,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    padding: Spacing.xl,
    paddingBottom: Spacing["3xl"],
    maxHeight: "80%",
  },
  modalTitle: {
    ...Typography.heading,
    marginBottom: Spacing.xl,
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.caption,
    fontWeight: "600",
    marginBottom: Spacing.sm,
  },
  input: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    ...Typography.body,
  },
  bowlerList: {
    gap: Spacing.sm,
  },
  bowlerOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  avgText: {
    ...Typography.caption,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
});
