import React, { useState } from "react";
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
import { useTournamentEvents, useCreateTournamentEvent, useDeleteTournamentEvent } from "@/lib/api";
import type { TournamentEvent } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RouteProps = RouteProp<RootStackParamList, "EventManagement">;
type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const formatOptions = [
  { value: "singles", label: "Singles" },
  { value: "doubles", label: "Doubles" },
  { value: "team", label: "Team" },
];

const scoringOptions = [
  { value: "handicap", label: "Handicap" },
  { value: "scratch", label: "Scratch" },
];

function OptionButton({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable onPress={onPress}>
      <View style={[
        styles.optionButton,
        { backgroundColor: selected ? theme.primary : theme.backgroundSecondary, borderColor: selected ? theme.primary : theme.border }
      ]}>
        <ThemedText style={[styles.optionLabel, { color: selected ? "#fff" : theme.text }]}>{label}</ThemedText>
      </View>
    </Pressable>
  );
}

function EventRow({ event, onPress, onDelete }: { event: TournamentEvent; onPress: () => void; onDelete: () => void }) {
  const { theme } = useTheme();

  return (
    <Pressable onPress={onPress}>
      <View style={[styles.eventRow, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
        <View style={styles.eventInfo}>
          <ThemedText style={styles.eventName}>{event.name}</ThemedText>
          <ThemedText style={[styles.eventMeta, { color: theme.textSecondary }]}>
            {event.format.charAt(0).toUpperCase() + event.format.slice(1)} - {event.scoringType.charAt(0).toUpperCase() + event.scoringType.slice(1)} - {event.gamesCount} games
          </ThemedText>
          {event.entryFee ? (
            <ThemedText style={[styles.eventFee, { color: theme.primary }]}>${event.entryFee} entry</ThemedText>
          ) : null}
        </View>
        <Pressable onPress={onDelete} hitSlop={12} style={styles.deleteBtn}>
          <Feather name="trash-2" size={18} color={theme.error} />
        </Pressable>
      </View>
    </Pressable>
  );
}

export default function EventManagementScreen() {
  const route = useRoute<RouteProps>();
  const navigation = useNavigation<NavigationProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { tournamentId, tournamentName } = route.params;
  const { data: events, isLoading } = useTournamentEvents(tournamentId);
  const createMutation = useCreateTournamentEvent(tournamentId);
  const deleteMutation = useDeleteTournamentEvent(tournamentId);

  const [showModal, setShowModal] = useState(false);
  const [newEventName, setNewEventName] = useState("");
  const [newEventFormat, setNewEventFormat] = useState<"singles" | "doubles" | "team">("singles");
  const [newEventScoring, setNewEventScoring] = useState<"scratch" | "handicap">("handicap");
  const [newEventGames, setNewEventGames] = useState("4");
  const [newEventFee, setNewEventFee] = useState("");

  const handleCreate = async () => {
    if (!newEventName.trim()) {
      Alert.alert("Error", "Please enter an event name");
      return;
    }

    try {
      await createMutation.mutateAsync({
        name: newEventName.trim(),
        format: newEventFormat,
        scoringType: newEventScoring,
        gamesCount: parseInt(newEventGames) || 4,
        entryFee: newEventFee || null,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowModal(false);
      setNewEventName("");
      setNewEventFee("");
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const handleDelete = (eventId: string, eventName: string) => {
    Alert.alert("Delete Event", `Are you sure you want to delete "${eventName}"? This will remove all scores and standings.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMutation.mutateAsync(eventId);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  const handleEventPress = (event: TournamentEvent) => {
    navigation.navigate("ScoreEntry", { eventId: event.id, eventName: event.name, tournamentId });
  };

  if (isLoading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={events || []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventRow
            event={item}
            onPress={() => handleEventPress(item)}
            onDelete={() => handleDelete(item.id, item.name)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl + 80 },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="clipboard" size={48} color={theme.textSecondary} />
            <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
              No events yet. Add events like "Singles HDCP" or "Doubles Scratch" to start tracking scores.
            </ThemedText>
          </View>
        }
      />

      <View style={[styles.fabContainer, { bottom: insets.bottom + Spacing.xl }]}>
        <Pressable
          onPress={() => setShowModal(true)}
          style={({ pressed }) => [styles.fab, { backgroundColor: theme.primary, opacity: pressed ? 0.8 : 1 }, Shadows.fab]}
        >
          <Feather name="plus" size={28} color="#fff" />
        </Pressable>
      </View>

      <Modal visible={showModal} animationType="slide" transparent>
        <Pressable style={styles.modalOverlay} onPress={() => setShowModal(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: theme.backgroundSecondary }]} onPress={(e) => e.stopPropagation()}>
            <ThemedText style={styles.modalTitle}>Add Event</ThemedText>

            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Event Name *</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., Singles HDCP"
                placeholderTextColor={theme.textSecondary}
                value={newEventName}
                onChangeText={setNewEventName}
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Format</ThemedText>
              <View style={styles.optionsRow}>
                {formatOptions.map((opt) => (
                  <OptionButton
                    key={opt.value}
                    label={opt.label}
                    selected={newEventFormat === opt.value}
                    onPress={() => setNewEventFormat(opt.value as any)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>Scoring Type</ThemedText>
              <View style={styles.optionsRow}>
                {scoringOptions.map((opt) => (
                  <OptionButton
                    key={opt.value}
                    label={opt.label}
                    selected={newEventScoring === opt.value}
                    onPress={() => setNewEventScoring(opt.value as any)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.rowInputs}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <ThemedText style={styles.label}>Games</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                  value={newEventGames}
                  onChangeText={setNewEventGames}
                  keyboardType="number-pad"
                />
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <ThemedText style={styles.label}>Entry Fee ($)</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                  placeholder="Optional"
                  placeholderTextColor={theme.textSecondary}
                  value={newEventFee}
                  onChangeText={setNewEventFee}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <Button title="Cancel" variant="secondary" onPress={() => setShowModal(false)} style={{ flex: 1 }} />
              <Button
                title={createMutation.isPending ? "" : "Add Event"}
                onPress={handleCreate}
                disabled={createMutation.isPending}
                style={{ flex: 1 }}
              >
                {createMutation.isPending ? <ActivityIndicator color="#fff" /> : null}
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
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  eventInfo: {
    flex: 1,
  },
  eventName: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  eventMeta: {
    ...Typography.caption,
  },
  eventFee: {
    ...Typography.caption,
    fontWeight: "600",
    marginTop: Spacing.xs,
  },
  deleteBtn: {
    padding: Spacing.sm,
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
  optionsRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  optionButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  optionLabel: {
    ...Typography.caption,
    fontWeight: "500",
  },
  rowInputs: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
});
