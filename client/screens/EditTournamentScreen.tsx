import React, { useState, useEffect } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator, Pressable } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { DatePicker } from "@/components/DatePicker";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournament, useUpdateTournament, useDeleteTournament } from "@/lib/api";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import { HandicapPolicyEditor } from "@/components/HandicapPolicyEditor";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type EditRouteProp = RouteProp<RootStackParamList, "EditTournament">;

const formatOptions = [
  { value: "scratch", label: "Scratch" },
  { value: "handicap", label: "Handicap" },
  { value: "mixed", label: "Mixed" },
];

const statusOptions = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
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

export default function EditTournamentScreen() {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<EditRouteProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const { data, isLoading: isLoadingTournament } = useTournament(route.params.id);
  const updateMutation = useUpdateTournament();
  const deleteMutation = useDeleteTournament();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [entryFee, setEntryFee] = useState("");
  const [format, setFormat] = useState("scratch");
  const [prizeFund, setPrizeFund] = useState("");
  const [divisions, setDivisions] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [status, setStatus] = useState("draft");

  useEffect(() => {
    if (data?.tournament) {
      const t = data.tournament;
      setName(t.name);
      setDescription(t.description || "");
      const dateStr = t.startDate.split("T")[0];
      const [year, month, day] = dateStr.split("-").map(Number);
      setStartDate(new Date(year, month - 1, day));
      setEntryFee(t.entryFee || "");
      setFormat(t.format);
      setPrizeFund(t.prizeFund || "");
      setDivisions(t.divisions || "");
      setExternalLink(t.externalLink || "");
      setStatus(t.status);
    }
  }, [data]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter a tournament name");
      return;
    }

    if (!startDate) {
      Alert.alert("Error", "Please select a start date");
      return;
    }

    const formatDateToYYYYMMDD = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    try {
      await updateMutation.mutateAsync({
        id: route.params.id,
        data: {
          name: name.trim(),
          description: description.trim() || undefined,
          startDate: formatDateToYYYYMMDD(startDate),
          entryFee: entryFee || undefined,
          format: format as any,
          prizeFund: prizeFund.trim() || undefined,
          divisions: divisions.trim() || undefined,
          externalLink: externalLink.trim() || undefined,
          status: status as any,
        },
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Tournament updated!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Failed to update tournament");
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Tournament", "Are you sure you want to delete this tournament? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMutation.mutateAsync(route.params.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.goBack();
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  if (isLoadingTournament) {
    return (
      <ThemedView style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl },
        ]}
      >
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Tournament Name *</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Description</ThemedText>
            <TextInput
              style={[styles.textArea, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Start Date</ThemedText>
            <DatePicker
              value={startDate}
              onChange={setStartDate}
              placeholder="Select start date"
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <ThemedText style={styles.label}>Entry Fee ($)</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                value={entryFee}
                onChangeText={setEntryFee}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <ThemedText style={styles.label}>Prize Fund</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                value={prizeFund}
                onChangeText={setPrizeFund}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Format</ThemedText>
            <View style={styles.optionsRow}>
              {formatOptions.map((opt) => (
                <OptionButton
                  key={opt.value}
                  label={opt.label}
                  selected={format === opt.value}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setFormat(opt.value);
                  }}
                />
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Status</ThemedText>
            <View style={styles.optionsRow}>
              {statusOptions.map((opt) => (
                <OptionButton
                  key={opt.value}
                  label={opt.label}
                  selected={status === opt.value}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setStatus(opt.value);
                  }}
                />
              ))}
            </View>
          </View>

          {format !== "scratch" ? (
            <HandicapPolicyEditor 
              tournamentId={route.params.id} 
              tournamentFormat={format}
            />
          ) : null}

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Divisions</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              value={divisions}
              onChangeText={setDivisions}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>External Registration Link</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              value={externalLink}
              onChangeText={setExternalLink}
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          <Button
            title={updateMutation.isPending ? "" : "Save Changes"}
            onPress={handleSubmit}
            disabled={updateMutation.isPending}
            style={{ marginTop: Spacing.lg }}
          >
            {updateMutation.isPending ? <ActivityIndicator color="#fff" /> : null}
          </Button>

          <Button
            title={deleteMutation.isPending ? "" : "Delete Tournament"}
            onPress={handleDelete}
            variant="secondary"
            disabled={deleteMutation.isPending}
            style={{ marginTop: Spacing.md, borderColor: theme.error }}
          >
            {deleteMutation.isPending ? <ActivityIndicator color={theme.error} /> : null}
          </Button>
        </View>
      </KeyboardAwareScrollViewCompat>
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
  content: {
    paddingHorizontal: Spacing.lg,
  },
  form: {
    gap: Spacing.lg,
  },
  inputGroup: {
    gap: Spacing.sm,
  },
  label: {
    ...Typography.caption,
    fontWeight: "600",
  },
  input: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    ...Typography.body,
  },
  textArea: {
    height: 100,
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    ...Typography.body,
  },
  row: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  optionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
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
});
