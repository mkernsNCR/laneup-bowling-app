import React, { useState, useEffect } from "react";
import { View, StyleSheet, Pressable, Switch, TextInput, Modal, ScrollView, Keyboard, TouchableWithoutFeedback } from "react-native";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { 
  useHandicapPolicy, 
  useCreateHandicapPolicy, 
  useUpdateHandicapPolicy,
  useSimulateHandicap,
  type HandicapPolicy 
} from "@/lib/api";

const ROUNDING_OPTIONS = [
  { value: "floor", label: "Round Down", description: "Always round to lower number" },
  { value: "round", label: "Standard", description: "Round to nearest number" },
  { value: "ceil", label: "Round Up", description: "Always round to higher number" },
];

const AVERAGE_RULES = [
  { value: "usbc_verified", label: "USBC Verified", description: "Use USBC verified average" },
  { value: "highest_league", label: "Highest League", description: "Use highest league average" },
  { value: "composite", label: "Composite", description: "Use composite average" },
  { value: "current_season", label: "Current Season", description: "Use current season average" },
  { value: "prior_season", label: "Prior Season", description: "Use prior season average" },
];

interface HandicapPolicyEditorProps {
  tournamentId: string;
  tournamentFormat?: string;
}

export function HandicapPolicyEditor({ tournamentId, tournamentFormat }: HandicapPolicyEditorProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, isLoading, refetch } = useHandicapPolicy(tournamentId);
  const createMutation = useCreateHandicapPolicy(tournamentId);
  const updateMutation = useUpdateHandicapPolicy(tournamentId);
  const simulateMutation = useSimulateHandicap(tournamentId);

  const [modalVisible, setModalVisible] = useState(false);
  const [simulatorVisible, setSimulatorVisible] = useState(false);
  const [testAverage, setTestAverage] = useState("180");
  const [simulationResult, setSimulationResult] = useState<any>(null);

  const [formData, setFormData] = useState<{
    enabled: boolean;
    baseScore: number;
    percent: number;
    roundingMode: "floor" | "round" | "ceil";
    minHandicap: number;
    maxHandicap: number;
    minGamesRequired: number;
    enteringAverageRule: "usbc_verified" | "highest_league" | "composite" | "current_season" | "prior_season";
    useFallbackComposite: boolean;
    scratchIfNoAverage: boolean;
    allowNegativeHandicap: boolean;
  }>({
    enabled: true,
    baseScore: 230,
    percent: 0.9,
    roundingMode: "floor",
    minHandicap: 0,
    maxHandicap: 60,
    minGamesRequired: 21,
    enteringAverageRule: "usbc_verified",
    useFallbackComposite: true,
    scratchIfNoAverage: true,
    allowNegativeHandicap: false,
  });

  useEffect(() => {
    if (data?.policy) {
      setFormData({
        enabled: data.policy.enabled,
        baseScore: data.policy.baseScore,
        percent: parseFloat(data.policy.percent),
        roundingMode: data.policy.roundingMode,
        minHandicap: data.policy.minHandicap ?? 0,
        maxHandicap: data.policy.maxHandicap ?? 60,
        minGamesRequired: data.policy.minGamesRequired,
        enteringAverageRule: data.policy.enteringAverageRule,
        useFallbackComposite: data.policy.useFallbackComposite,
        scratchIfNoAverage: data.policy.scratchIfNoAverage,
        allowNegativeHandicap: data.policy.allowNegativeHandicap,
      });
    }
  }, [data?.policy]);

  const handleSave = async () => {
    try {
      const payload = {
        ...formData,
        percent: formData.percent.toString(),
      };

      if (data?.policy) {
        await updateMutation.mutateAsync(payload as any);
      } else {
        await createMutation.mutateAsync(payload as any);
      }
      setModalVisible(false);
      refetch();
    } catch (error) {
      console.error("Failed to save policy:", error);
    }
  };

  const handleSimulate = async () => {
    const avg = parseInt(testAverage, 10);
    if (isNaN(avg) || avg < 0 || avg > 300) return;

    try {
      const result = await simulateMutation.mutateAsync(avg);
      setSimulationResult(result.simulation);
    } catch (error) {
      console.error("Simulation failed:", error);
    }
  };

  if (tournamentFormat === "scratch") {
    return null;
  }

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const policy = data?.policy;
  const summary = data?.summary;

  return (
    <View style={styles.container}>
      <ThemedText style={styles.sectionTitle}>Handicap Policy</ThemedText>
      
      {isLoading ? (
        <ThemedText style={[styles.statusText, { color: theme.textSecondary }]}>Loading...</ThemedText>
      ) : policy ? (
        <View style={[styles.policyCard, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
          <View style={styles.policyHeader}>
            <View style={[styles.statusBadge, { backgroundColor: policy.enabled ? theme.success + "20" : theme.textSecondary + "20" }]}>
              <ThemedText style={[styles.statusBadgeText, { color: policy.enabled ? theme.success : theme.textSecondary }]}>
                {policy.enabled ? "Active" : "Disabled"}
              </ThemedText>
            </View>
            <Pressable onPress={() => setModalVisible(true)} style={[styles.editButton, { backgroundColor: theme.primary + "20" }]}>
              <Feather name="edit-2" size={14} color={theme.primary} />
              <ThemedText style={[styles.editButtonText, { color: theme.primary }]}>Edit</ThemedText>
            </Pressable>
          </View>
          <ThemedText style={[styles.policySummary, { color: theme.textSecondary }]}>{summary}</ThemedText>
          <Pressable onPress={() => setSimulatorVisible(true)} style={[styles.simulatorButton, { borderColor: theme.border }]}>
            <Feather name="play" size={14} color={theme.text} />
            <ThemedText style={styles.simulatorButtonText}>Test Calculator</ThemedText>
          </Pressable>
        </View>
      ) : (
        <Pressable 
          style={[styles.setupButton, { backgroundColor: theme.primary }]} 
          onPress={() => setModalVisible(true)}
        >
          <Feather name="plus" size={18} color="#fff" />
          <ThemedText style={styles.setupButtonText}>Set Up Handicap Policy</ThemedText>
        </Pressable>
      )}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable 
            style={[styles.modalContent, { backgroundColor: theme.backgroundSecondary, paddingBottom: insets.bottom + Spacing.lg }]} 
            onPress={(e) => e.stopPropagation()}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.modalHandle} />
              <ThemedText style={styles.modalTitle}>Handicap Policy</ThemedText>

              <View style={styles.formRow}>
                <ThemedText>Enable Handicap</ThemedText>
                <Switch 
                  value={formData.enabled} 
                  onValueChange={(v) => setFormData({ ...formData, enabled: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.label}>Base Score</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                  value={formData.baseScore.toString()}
                  onChangeText={(v) => setFormData({ ...formData, baseScore: parseInt(v) || 0 })}
                  keyboardType="number-pad"
                  placeholder="230"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.label}>Handicap Percentage: {(formData.percent * 100).toFixed(0)}%</ThemedText>
                <View style={styles.percentButtons}>
                  {[0.80, 0.85, 0.90, 0.95, 1.00].map((p) => (
                    <Pressable
                      key={p}
                      style={[
                        styles.percentButton,
                        { borderColor: formData.percent === p ? theme.primary : theme.border },
                        formData.percent === p && { backgroundColor: theme.primary + "20" },
                      ]}
                      onPress={() => setFormData({ ...formData, percent: p })}
                    >
                      <ThemedText style={formData.percent === p ? { color: theme.primary } : undefined}>
                        {(p * 100).toFixed(0)}%
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.label}>Rounding</ThemedText>
                <View style={styles.optionButtons}>
                  {ROUNDING_OPTIONS.map((opt) => (
                    <Pressable
                      key={opt.value}
                      style={[
                        styles.optionButton,
                        { borderColor: formData.roundingMode === opt.value ? theme.primary : theme.border },
                        formData.roundingMode === opt.value && { backgroundColor: theme.primary + "20" },
                      ]}
                      onPress={() => setFormData({ ...formData, roundingMode: opt.value as any })}
                    >
                      <ThemedText style={formData.roundingMode === opt.value ? { color: theme.primary, fontWeight: "600" } : undefined}>
                        {opt.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.formRowTwo}>
                <View style={styles.halfInput}>
                  <ThemedText style={styles.label}>Min Handicap</ThemedText>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={formData.minHandicap.toString()}
                    onChangeText={(v) => setFormData({ ...formData, minHandicap: parseInt(v) || 0 })}
                    keyboardType="number-pad"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
                <View style={styles.halfInput}>
                  <ThemedText style={styles.label}>Max Handicap</ThemedText>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={formData.maxHandicap.toString()}
                    onChangeText={(v) => setFormData({ ...formData, maxHandicap: parseInt(v) || 0 })}
                    keyboardType="number-pad"
                    placeholderTextColor={theme.textSecondary}
                  />
                </View>
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.label}>Min Games Required</ThemedText>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                  value={formData.minGamesRequired.toString()}
                  onChangeText={(v) => setFormData({ ...formData, minGamesRequired: parseInt(v) || 21 })}
                  keyboardType="number-pad"
                  placeholderTextColor={theme.textSecondary}
                />
              </View>

              <View style={styles.formGroup}>
                <ThemedText style={styles.label}>Entering Average Rule</ThemedText>
                <View style={styles.optionButtonsWrap}>
                  {AVERAGE_RULES.map((opt) => (
                    <Pressable
                      key={opt.value}
                      style={[
                        styles.optionButtonSmall,
                        { borderColor: formData.enteringAverageRule === opt.value ? theme.primary : theme.border },
                        formData.enteringAverageRule === opt.value && { backgroundColor: theme.primary + "20" },
                      ]}
                      onPress={() => setFormData({ ...formData, enteringAverageRule: opt.value as any })}
                    >
                      <ThemedText 
                        style={[
                          styles.optionButtonSmallText,
                          formData.enteringAverageRule === opt.value && { color: theme.primary }
                        ]}
                      >
                        {opt.label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View style={styles.switchRow}>
                <View style={styles.switchLabel}>
                  <ThemedText>Use composite if no qualified average</ThemedText>
                </View>
                <Switch 
                  value={formData.useFallbackComposite} 
                  onValueChange={(v) => setFormData({ ...formData, useFallbackComposite: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>

              <View style={styles.switchRow}>
                <View style={styles.switchLabel}>
                  <ThemedText>Bowl scratch if no average available</ThemedText>
                </View>
                <Switch 
                  value={formData.scratchIfNoAverage} 
                  onValueChange={(v) => setFormData({ ...formData, scratchIfNoAverage: v })}
                  trackColor={{ true: theme.primary }}
                />
              </View>

              <View style={styles.modalActions}>
                <Pressable style={[styles.cancelButton, { borderColor: theme.border }]} onPress={() => setModalVisible(false)}>
                  <ThemedText>Cancel</ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.saveButton, { backgroundColor: theme.primary, opacity: isSaving ? 0.5 : 1 }]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  <ThemedText style={styles.saveButtonText}>{isSaving ? "Saving..." : "Save Policy"}</ThemedText>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal visible={simulatorVisible} transparent animationType="slide" onRequestClose={() => setSimulatorVisible(false)}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View 
                style={[styles.simulatorModal, { backgroundColor: theme.backgroundSecondary, paddingBottom: insets.bottom + Spacing.lg }]} 
              >
                <View style={styles.modalHandle} />
                <ThemedText style={styles.modalTitle}>Handicap Calculator</ThemedText>
                <ThemedText style={[styles.simulatorSubtitle, { color: theme.textSecondary }]}>
                  Test how handicaps will be calculated
                </ThemedText>

                <View style={styles.simulatorInput}>
                  <ThemedText style={styles.label}>Enter Average</ThemedText>
                  <TextInput
                    style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                    value={testAverage}
                    onChangeText={setTestAverage}
                    keyboardType="number-pad"
                    placeholder="180"
                    placeholderTextColor={theme.textSecondary}
                    returnKeyType="done"
                    onSubmitEditing={Keyboard.dismiss}
                  />
                  <Pressable 
                    style={[styles.calculateButton, { backgroundColor: theme.primary }]} 
                    onPress={() => { Keyboard.dismiss(); handleSimulate(); }}
                    disabled={simulateMutation.isPending}
                  >
                    <ThemedText style={styles.calculateButtonText}>
                      {simulateMutation.isPending ? "Calculating..." : "Calculate"}
                    </ThemedText>
                  </Pressable>
                </View>

                {simulationResult ? (
                  <View style={[styles.resultCard, { backgroundColor: theme.backgroundTertiary, borderColor: theme.border }]}>
                    <View style={styles.resultRow}>
                      <ThemedText style={[styles.resultLabel, { color: theme.textSecondary }]}>Entering Average</ThemedText>
                      <ThemedText style={styles.resultValue}>{simulationResult.enteringAverage ?? "N/A"}</ThemedText>
                    </View>
                    <View style={styles.resultRow}>
                      <ThemedText style={[styles.resultLabel, { color: theme.textSecondary }]}>Computed Handicap</ThemedText>
                      <ThemedText style={[styles.resultValueLarge, { color: theme.primary }]}>
                        {simulationResult.computedHandicap}
                      </ThemedText>
                    </View>
                    {simulationResult.wasCapped ? (
                      <View style={[styles.capNote, { backgroundColor: theme.warning + "20" }]}>
                        <Feather name="alert-circle" size={14} color={theme.warning} />
                        <ThemedText style={[styles.capNoteText, { color: theme.warning }]}>
                          Capped: {simulationResult.capApplied}
                        </ThemedText>
                      </View>
                    ) : null}
                    <ThemedText style={[styles.computationNotes, { color: theme.textSecondary }]}>
                      {simulationResult.computationNotes}
                    </ThemedText>
                  </View>
                ) : null}

                <Pressable style={[styles.closeButton, { borderColor: theme.border }]} onPress={() => setSimulatorVisible(false)}>
                  <ThemedText>Close</ThemedText>
                </Pressable>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.md,
  },
  statusText: {
    ...Typography.body,
  },
  policyCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  policyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "600",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  editButtonText: {
    fontSize: 12,
    fontWeight: "600",
  },
  policySummary: {
    ...Typography.body,
    marginBottom: Spacing.md,
  },
  simulatorButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  simulatorButtonText: {
    fontSize: 14,
  },
  setupButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  setupButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: "90%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    ...Typography.heading,
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  formRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  formGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.caption,
    marginBottom: Spacing.xs,
  },
  input: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    fontSize: 16,
  },
  percentButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  percentButton: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  optionButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  optionButton: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    alignItems: "center",
  },
  optionButtonsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  optionButtonSmall: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  optionButtonSmallText: {
    fontSize: 12,
  },
  formRowTwo: {
    flexDirection: "row",
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  halfInput: {
    flex: 1,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  switchLabel: {
    flex: 1,
    paddingRight: Spacing.md,
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  cancelButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  saveButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  simulatorModal: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
  },
  simulatorSubtitle: {
    ...Typography.body,
    textAlign: "center",
    marginBottom: Spacing.lg,
  },
  simulatorInput: {
    marginBottom: Spacing.lg,
  },
  calculateButton: {
    marginTop: Spacing.md,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  calculateButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  resultCard: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  resultLabel: {
    ...Typography.caption,
  },
  resultValue: {
    ...Typography.body,
    fontWeight: "600",
  },
  resultValueLarge: {
    fontSize: 24,
    fontWeight: "700",
  },
  capNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
  },
  capNoteText: {
    fontSize: 12,
  },
  computationNotes: {
    ...Typography.caption,
    marginTop: Spacing.sm,
  },
  closeButton: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
});
