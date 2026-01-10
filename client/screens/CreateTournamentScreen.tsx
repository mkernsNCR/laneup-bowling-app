import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useCreateTournament, useVenues } from "@/lib/api";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const formatOptions = [
  { value: "scratch", label: "Scratch" },
  { value: "handicap", label: "Handicap" },
  { value: "mixed", label: "Mixed" },
];

const registrationOptions = [
  { value: "in_app", label: "In-App Registration" },
  { value: "external", label: "External Link Only" },
  { value: "both", label: "Both" },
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

export default function CreateTournamentScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const createMutation = useCreateTournament();
  const { data: venues } = useVenues();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [entryFee, setEntryFee] = useState("");
  const [format, setFormat] = useState("scratch");
  const [prizeFund, setPrizeFund] = useState("");
  const [divisions, setDivisions] = useState("");
  const [registrationType, setRegistrationType] = useState("in_app");
  const [externalLink, setExternalLink] = useState("");
  const [venueId, setVenueId] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter a tournament name");
      return;
    }
    if (!startDate.trim()) {
      Alert.alert("Error", "Please enter a start date");
      return;
    }

    const parsedDate = new Date(startDate);
    if (isNaN(parsedDate.getTime())) {
      Alert.alert("Error", "Please enter a valid date (YYYY-MM-DD)");
      return;
    }

    try {
      await createMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        startDate: parsedDate.toISOString(),
        entryFee: entryFee ? entryFee : undefined,
        format: format as any,
        prizeFund: prizeFund.trim() || undefined,
        divisions: divisions.trim() || undefined,
        registrationType: registrationType as any,
        externalLink: externalLink.trim() || undefined,
        venueId: venueId || undefined,
        status,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", `Tournament ${status === "published" ? "published" : "saved as draft"}!`, [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Failed to create tournament");
    }
  };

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
              placeholder="e.g., Spring Championship"
              placeholderTextColor={theme.textSecondary}
              value={name}
              onChangeText={setName}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Description</ThemedText>
            <TextInput
              style={[styles.textArea, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="Tournament details, rules, and information..."
              placeholderTextColor={theme.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Start Date * (YYYY-MM-DD)</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="2025-03-15"
              placeholderTextColor={theme.textSecondary}
              value={startDate}
              onChangeText={setStartDate}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <ThemedText style={styles.label}>Entry Fee ($)</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                placeholder="50"
                placeholderTextColor={theme.textSecondary}
                value={entryFee}
                onChangeText={setEntryFee}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <ThemedText style={styles.label}>Prize Fund</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                placeholder="$1,000"
                placeholderTextColor={theme.textSecondary}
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
            <ThemedText style={styles.label}>Divisions</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g., Open, Senior, Women's"
              placeholderTextColor={theme.textSecondary}
              value={divisions}
              onChangeText={setDivisions}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Registration Type</ThemedText>
            <View style={styles.optionsColumn}>
              {registrationOptions.map((opt) => (
                <OptionButton
                  key={opt.value}
                  label={opt.label}
                  selected={registrationType === opt.value}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRegistrationType(opt.value);
                  }}
                />
              ))}
            </View>
          </View>

          {registrationType !== "in_app" ? (
            <View style={styles.inputGroup}>
              <ThemedText style={styles.label}>External Registration Link</ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                placeholder="https://..."
                placeholderTextColor={theme.textSecondary}
                value={externalLink}
                onChangeText={setExternalLink}
                keyboardType="url"
                autoCapitalize="none"
              />
            </View>
          ) : null}

          <View style={styles.buttonRow}>
            <Button
              title={createMutation.isPending ? "" : "Save Draft"}
              onPress={() => {
                setStatus("draft");
                handleSubmit();
              }}
              variant="secondary"
              disabled={createMutation.isPending}
              style={{ flex: 1 }}
            >
              {createMutation.isPending && status === "draft" ? <ActivityIndicator color={theme.primary} /> : null}
            </Button>
            <Button
              title={createMutation.isPending ? "" : "Publish"}
              onPress={() => {
                setStatus("published");
                handleSubmit();
              }}
              disabled={createMutation.isPending}
              style={{ flex: 1 }}
            >
              {createMutation.isPending && status === "published" ? <ActivityIndicator color="#fff" /> : null}
            </Button>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    gap: Spacing.sm,
  },
  optionsColumn: {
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
  buttonRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
});
