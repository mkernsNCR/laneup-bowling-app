import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator, Pressable, Switch } from "react-native";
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
import { DatePicker } from "@/components/DatePicker";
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

const ROUNDING_OPTIONS = [
  { value: "floor", label: "Down" },
  { value: "round", label: "Standard" },
  { value: "ceil", label: "Up" },
];

interface HandicapPolicyForm {
  enabled: boolean;
  baseScore: string;
  percent: number;
  roundingMode: "floor" | "round" | "ceil";
  minHandicap: string;
  maxHandicap: string;
}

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
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [entryFee, setEntryFee] = useState("");
  const [format, setFormat] = useState("scratch");
  const [prizeFund, setPrizeFund] = useState("");
  const [divisions, setDivisions] = useState("");
  const [registrationType, setRegistrationType] = useState("in_app");
  const [externalLink, setExternalLink] = useState("");
  const [venueId, setVenueId] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("draft");

  const [handicapPolicy, setHandicapPolicy] = useState<HandicapPolicyForm>({
    enabled: true,
    baseScore: "230",
    percent: 0.9,
    roundingMode: "floor",
    minHandicap: "0",
    maxHandicap: "60",
  });

  const showHandicapPolicy = format === "handicap" || format === "mixed";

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
      const payload: any = {
        name: name.trim(),
        description: description.trim() || undefined,
        startDate: formatDateToYYYYMMDD(startDate),
        entryFee: entryFee ? entryFee : undefined,
        format: format as any,
        prizeFund: prizeFund.trim() || undefined,
        divisions: divisions.trim() || undefined,
        registrationType: registrationType as any,
        externalLink: externalLink.trim() || undefined,
        venueId: venueId || undefined,
        status,
      };

      if (showHandicapPolicy) {
        payload.handicapPolicy = {
          enabled: handicapPolicy.enabled,
          baseScore: parseInt(handicapPolicy.baseScore) || 230,
          percent: handicapPolicy.percent.toString(),
          roundingMode: handicapPolicy.roundingMode,
          minHandicap: parseInt(handicapPolicy.minHandicap) || 0,
          maxHandicap: parseInt(handicapPolicy.maxHandicap) || 60,
        };
      }

      await createMutation.mutateAsync(payload);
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
            <ThemedText style={styles.label}>Start Date *</ThemedText>
            <DatePicker
              value={startDate}
              onChange={setStartDate}
              placeholder="Select start date"
              minimumDate={new Date()}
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

          {showHandicapPolicy ? (
            <View style={[styles.handicapSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
              <View style={styles.handicapHeader}>
                <ThemedText style={styles.handicapTitle}>Handicap Settings</ThemedText>
                <Switch
                  value={handicapPolicy.enabled}
                  onValueChange={(v) => setHandicapPolicy({ ...handicapPolicy, enabled: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>

              <View style={styles.handicapRow}>
                <View style={styles.halfWidth}>
                  <ThemedText style={styles.smallLabel}>Base Score</ThemedText>
                  <TextInput
                    style={[styles.smallInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={handicapPolicy.baseScore}
                    onChangeText={(v) => setHandicapPolicy({ ...handicapPolicy, baseScore: v })}
                    keyboardType="number-pad"
                    placeholder="230"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={styles.halfWidth}>
                  <ThemedText style={styles.smallLabel}>Percentage</ThemedText>
                  <View style={styles.percentRow}>
                    {[0.80, 0.90, 1.00].map((p) => (
                      <Pressable
                        key={p}
                        style={[
                          styles.percentBtn,
                          { borderColor: handicapPolicy.percent === p ? theme.primary : theme.border },
                          handicapPolicy.percent === p && { backgroundColor: theme.primary + "20" },
                        ]}
                        onPress={() => setHandicapPolicy({ ...handicapPolicy, percent: p })}
                      >
                        <ThemedText style={[styles.percentText, handicapPolicy.percent === p && { color: theme.primary }]}>
                          {(p * 100).toFixed(0)}%
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              <View style={styles.handicapRow}>
                <View style={styles.halfWidth}>
                  <ThemedText style={styles.smallLabel}>Min Handicap</ThemedText>
                  <TextInput
                    style={[styles.smallInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={handicapPolicy.minHandicap}
                    onChangeText={(v) => setHandicapPolicy({ ...handicapPolicy, minHandicap: v })}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={styles.halfWidth}>
                  <ThemedText style={styles.smallLabel}>Max Handicap</ThemedText>
                  <TextInput
                    style={[styles.smallInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={handicapPolicy.maxHandicap}
                    onChangeText={(v) => setHandicapPolicy({ ...handicapPolicy, maxHandicap: v })}
                    keyboardType="number-pad"
                    placeholder="60"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <ThemedText style={styles.smallLabel}>Rounding</ThemedText>
                <View style={styles.optionsRow}>
                  {ROUNDING_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      style={[
                        styles.roundingBtn,
                        { borderColor: handicapPolicy.roundingMode === opt.value ? theme.primary : theme.border },
                        handicapPolicy.roundingMode === opt.value && { backgroundColor: theme.primary + "20" },
                      ]}
                      onPress={() => setHandicapPolicy({ ...handicapPolicy, roundingMode: opt.value as any })}
                    >
                      <ThemedText style={handicapPolicy.roundingMode === opt.value ? { color: theme.primary } : undefined}>
                        {opt.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>
          ) : null}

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
  handicapSection: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  handicapHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  handicapTitle: {
    ...Typography.subheading,
    fontSize: 14,
  },
  handicapRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  halfWidth: {
    flex: 1,
  },
  smallLabel: {
    ...Typography.caption,
    fontSize: 12,
    marginBottom: Spacing.xs,
  },
  smallInput: {
    height: 40,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    fontSize: 14,
  },
  percentRow: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  percentBtn: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  percentText: {
    fontSize: 12,
    fontWeight: "500",
  },
  roundingBtn: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
});
