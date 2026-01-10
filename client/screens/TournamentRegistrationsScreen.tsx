import React, { useCallback, useState } from "react";
import { View, StyleSheet, FlatList, RefreshControl, Pressable, Modal, Alert, Linking, Platform, TextInput } from "react-native";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Spacing, BorderRadius, Shadows, Typography } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useTournamentRegistrations, useVerifyRegistration, useComputeHandicap } from "@/lib/api";
import type { Registration, AverageVerificationStatus } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RegistrationsRouteProp = RouteProp<RootStackParamList, "TournamentRegistrations">;

const VERIFICATION_STATUSES: { value: AverageVerificationStatus; label: string; icon: string }[] = [
  { value: "unverified", label: "Unverified", icon: "help-circle" },
  { value: "pending", label: "Pending", icon: "clock" },
  { value: "verified", label: "Verified", icon: "check-circle" },
  { value: "flagged", label: "Flagged", icon: "alert-triangle" },
];

function VerificationBadge({ status, onPress }: { status: AverageVerificationStatus; onPress?: () => void }) {
  const { theme } = useTheme();

  const getStatusConfig = (s: AverageVerificationStatus) => {
    switch (s) {
      case "verified": return { color: theme.success, icon: "check-circle" as const };
      case "pending": return { color: theme.warning, icon: "clock" as const };
      case "flagged": return { color: theme.error, icon: "alert-triangle" as const };
      default: return { color: theme.textSecondary, icon: "help-circle" as const };
    }
  };

  const config = getStatusConfig(status);
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <Pressable
      onPress={onPress}
      style={[styles.verificationBadge, { backgroundColor: config.color + "20", borderColor: config.color }]}
    >
      <Feather name={config.icon} size={12} color={config.color} />
      <ThemedText style={[styles.verificationText, { color: config.color }]}>{label}</ThemedText>
      {onPress ? <Feather name="chevron-down" size={12} color={config.color} /> : null}
    </Pressable>
  );
}

function VerificationModal({
  visible,
  onClose,
  registration,
  onUpdateStatus,
  isUpdating,
}: {
  visible: boolean;
  onClose: () => void;
  registration: Registration | null;
  onUpdateStatus: (status: AverageVerificationStatus, notes?: string) => void;
  isUpdating: boolean;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [selectedStatus, setSelectedStatus] = useState<AverageVerificationStatus | null>(null);
  const [notes, setNotes] = useState("");

  if (!registration) return null;

  const handleLookupUSBC = () => {
    const usbcUrl = `http://webapps.bowl.com/USBCFindA/Home/Member`;
    Linking.openURL(usbcUrl);
  };

  const handleConfirm = () => {
    if (selectedStatus) {
      onUpdateStatus(selectedStatus, notes.trim() || undefined);
      setSelectedStatus(null);
      setNotes("");
    }
  };

  const handleClose = () => {
    setSelectedStatus(null);
    setNotes("");
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={styles.modalOverlay} onPress={handleClose}>
        <Pressable style={[styles.modalContent, { backgroundColor: theme.backgroundSecondary, paddingBottom: insets.bottom + Spacing.lg }]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.modalHandle} />
          
          <ThemedText style={styles.modalTitle}>Verify Average</ThemedText>
          <ThemedText style={[styles.modalSubtitle, { color: theme.textSecondary }]}>
            {registration.bowlerName} {registration.average ? `- Avg: ${registration.average}` : ""}
          </ThemedText>

          <Pressable style={[styles.usbcButton, { backgroundColor: theme.primary }]} onPress={handleLookupUSBC}>
            <Feather name="external-link" size={18} color="#fff" />
            <ThemedText style={styles.usbcButtonText}>Look Up on USBC (bowl.com)</ThemedText>
          </Pressable>

          <ThemedText style={[styles.sectionLabel, { color: theme.textSecondary }]}>Set Verification Status</ThemedText>

          <View style={styles.statusGrid}>
            {VERIFICATION_STATUSES.map((item) => {
              const isSelected = selectedStatus === item.value || (!selectedStatus && registration.averageVerificationStatus === item.value);
              const getColor = () => {
                switch (item.value) {
                  case "verified": return theme.success;
                  case "pending": return theme.warning;
                  case "flagged": return theme.error;
                  default: return theme.textSecondary;
                }
              };
              const color = getColor();

              return (
                <Pressable
                  key={item.value}
                  style={[
                    styles.statusOption,
                    { borderColor: isSelected ? color : theme.border },
                    isSelected && { backgroundColor: color + "20" },
                  ]}
                  onPress={() => setSelectedStatus(item.value)}
                >
                  <Feather name={item.icon as any} size={20} color={isSelected ? color : theme.textSecondary} />
                  <ThemedText style={[styles.statusOptionText, isSelected && { color }]}>{item.label}</ThemedText>
                </Pressable>
              );
            })}
          </View>

          <ThemedText style={[styles.sectionLabel, { color: theme.textSecondary, marginTop: Spacing.md }]}>Verification Notes (Optional)</ThemedText>
          <TextInput
            style={[styles.notesInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
            placeholder="Add notes about this verification..."
            placeholderTextColor={theme.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={2}
          />

          <View style={styles.modalActions}>
            <Pressable style={[styles.cancelButton, { borderColor: theme.border }]} onPress={handleClose}>
              <ThemedText>Cancel</ThemedText>
            </Pressable>
            <Pressable
              style={[styles.confirmButton, { backgroundColor: theme.primary, opacity: !selectedStatus || isUpdating ? 0.5 : 1 }]}
              onPress={handleConfirm}
              disabled={!selectedStatus || isUpdating}
            >
              <ThemedText style={styles.confirmButtonText}>{isUpdating ? "Saving..." : "Save"}</ThemedText>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function RegistrationCard({
  registration,
  index,
  onVerifyPress,
  onComputeHandicap,
  isComputingHandicap,
}: {
  registration: Registration;
  index: number;
  onVerifyPress: () => void;
  onComputeHandicap: () => void;
  isComputingHandicap: boolean;
}) {
  const { theme } = useTheme();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "registered": return theme.success;
      case "interested": return theme.info;
      case "cancelled": return theme.error;
      default: return theme.textSecondary;
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
      <View style={styles.cardHeader}>
        <View style={[styles.numberBadge, { backgroundColor: theme.primary }]}>
          <ThemedText style={styles.numberText}>{index + 1}</ThemedText>
        </View>
        <View style={styles.cardInfo}>
          <ThemedText style={styles.name}>{registration.bowlerName}</ThemedText>
          <ThemedText style={[styles.email, { color: theme.textSecondary }]}>{registration.email}</ThemedText>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(registration.status) + "20" }]}>
          <ThemedText style={[styles.statusText, { color: getStatusColor(registration.status) }]}>
            {registration.status.charAt(0).toUpperCase() + registration.status.slice(1)}
          </ThemedText>
        </View>
      </View>

      <View style={styles.details}>
        {registration.phone ? (
          <View style={styles.detailRow}>
            <Feather name="phone" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{registration.phone}</ThemedText>
          </View>
        ) : null}
        {registration.division ? (
          <View style={styles.detailRow}>
            <Feather name="target" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{registration.division}</ThemedText>
          </View>
        ) : null}
        {registration.average ? (
          <View style={styles.detailRow}>
            <Feather name="bar-chart-2" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
              Avg: {registration.average} {registration.handicap ? `| Hdcp: ${registration.handicap}` : ""}
            </ThemedText>
          </View>
        ) : null}
        {registration.usbcId ? (
          <View style={styles.detailRow}>
            <Feather name="award" size={14} color={theme.textSecondary} />
            <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>
              USBC: {registration.usbcId}
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Feather name="clock" size={14} color={theme.textSecondary} />
          <ThemedText style={[styles.detailText, { color: theme.textSecondary }]}>{formatDate(registration.createdAt)}</ThemedText>
        </View>
      </View>

      {registration.average ? (
        <View style={styles.verificationSection}>
          <ThemedText style={[styles.verificationLabel, { color: theme.textSecondary }]}>Average Verification:</ThemedText>
          <VerificationBadge status={registration.averageVerificationStatus} onPress={onVerifyPress} />
        </View>
      ) : null}

      {registration.notes ? (
        <View style={[styles.notesBox, { backgroundColor: theme.backgroundTertiary }]}>
          <ThemedText style={[styles.notesText, { color: theme.textSecondary }]}>{registration.notes}</ThemedText>
        </View>
      ) : null}

      {registration.verificationNotes ? (
        <View style={[styles.notesBox, { backgroundColor: theme.warning + "10", borderLeftWidth: 3, borderLeftColor: theme.warning }]}>
          <ThemedText style={[styles.verificationNotesLabel, { color: theme.warning }]}>Verification Notes:</ThemedText>
          <ThemedText style={[styles.notesText, { color: theme.textSecondary }]}>{registration.verificationNotes}</ThemedText>
        </View>
      ) : null}

      <Pressable 
        style={[styles.computeButton, { borderColor: theme.border, opacity: isComputingHandicap ? 0.5 : 1 }]} 
        onPress={onComputeHandicap}
        disabled={isComputingHandicap}
      >
        <Feather name="percent" size={14} color={theme.text} />
        <ThemedText style={styles.computeButtonText}>
          {isComputingHandicap ? "Computing..." : "Compute Handicap"}
        </ThemedText>
      </Pressable>
    </View>
  );
}

function EmptyState() {
  const { theme } = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Feather name="users" size={64} color={theme.textSecondary} />
      <ThemedText style={styles.emptyTitle}>No Registrations Yet</ThemedText>
      <ThemedText style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
        Registrations will appear here once bowlers sign up for this tournament.
      </ThemedText>
    </View>
  );
}

export default function TournamentRegistrationsScreen() {
  const route = useRoute<RegistrationsRouteProp>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const tournamentId = route.params.tournamentId;
  const { data: registrations, isLoading, refetch, isRefetching } = useTournamentRegistrations(tournamentId);
  const verifyMutation = useVerifyRegistration(tournamentId);
  const computeHandicapMutation = useComputeHandicap(tournamentId);

  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [computingId, setComputingId] = useState<string | null>(null);

  const handleVerifyPress = useCallback((registration: Registration) => {
    setSelectedRegistration(registration);
    setModalVisible(true);
  }, []);

  const handleComputeHandicap = useCallback(async (registrationId: string) => {
    setComputingId(registrationId);
    try {
      await computeHandicapMutation.mutateAsync(registrationId);
      refetch();
      Alert.alert("Success", "Handicap computed successfully");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to compute handicap");
    } finally {
      setComputingId(null);
    }
  }, [computeHandicapMutation, refetch]);

  const handleUpdateStatus = useCallback(async (status: AverageVerificationStatus, notes?: string) => {
    if (!selectedRegistration) return;

    try {
      await verifyMutation.mutateAsync({
        registrationId: selectedRegistration.id,
        averageVerificationStatus: status,
        verificationNotes: notes,
      });
      setModalVisible(false);
      refetch();
    } catch (error) {
      Alert.alert("Error", "Failed to update verification status");
    }
  }, [selectedRegistration, verifyMutation, refetch]);

  const renderItem = useCallback(
    ({ item, index }: { item: Registration; index: number }) => (
      <RegistrationCard 
        registration={item} 
        index={index} 
        onVerifyPress={() => handleVerifyPress(item)}
        onComputeHandicap={() => handleComputeHandicap(item.id)}
        isComputingHandicap={computingId === item.id}
      />
    ),
    [handleVerifyPress, handleComputeHandicap, computingId]
  );

  const verifiedCount = registrations?.filter(r => r.averageVerificationStatus === "verified").length || 0;
  const unverifiedCount = registrations?.filter(r => r.average && r.averageVerificationStatus === "unverified").length || 0;
  const flaggedCount = registrations?.filter(r => r.averageVerificationStatus === "flagged").length || 0;

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={registrations || []}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.xl, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        scrollIndicatorInsets={{ bottom: insets.bottom }}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={theme.primary} progressViewOffset={headerHeight} />
        }
        ListHeaderComponent={
          (registrations?.length || 0) > 0 ? (
            <View style={[styles.summaryCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
              <ThemedText style={styles.summaryTitle}>{route.params.tournamentName}</ThemedText>
              <ThemedText style={[styles.summaryCount, { color: theme.primary }]}>
                {registrations?.length || 0} {registrations?.length === 1 ? "Registration" : "Registrations"}
              </ThemedText>
              <View style={styles.verificationStats}>
                {verifiedCount > 0 ? (
                  <View style={styles.statItem}>
                    <Feather name="check-circle" size={14} color={theme.success} />
                    <ThemedText style={[styles.statText, { color: theme.success }]}>{verifiedCount} Verified</ThemedText>
                  </View>
                ) : null}
                {unverifiedCount > 0 ? (
                  <View style={styles.statItem}>
                    <Feather name="help-circle" size={14} color={theme.textSecondary} />
                    <ThemedText style={[styles.statText, { color: theme.textSecondary }]}>{unverifiedCount} Unverified</ThemedText>
                  </View>
                ) : null}
                {flaggedCount > 0 ? (
                  <View style={styles.statItem}>
                    <Feather name="alert-triangle" size={14} color={theme.error} />
                    <ThemedText style={[styles.statText, { color: theme.error }]}>{flaggedCount} Flagged</ThemedText>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null
        }
        ListEmptyComponent={EmptyState}
        showsVerticalScrollIndicator={false}
      />

      <VerificationModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        registration={selectedRegistration}
        onUpdateStatus={handleUpdateStatus}
        isUpdating={verifyMutation.isPending}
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
    gap: Spacing.md,
  },
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
  },
  summaryTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  summaryCount: {
    ...Typography.heading,
    marginBottom: Spacing.md,
  },
  verificationStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  statText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  card: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  numberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  numberText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  cardInfo: {
    flex: 1,
  },
  name: {
    ...Typography.subheading,
  },
  email: {
    ...Typography.caption,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  statusText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  details: {
    gap: Spacing.xs,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  detailText: {
    ...Typography.caption,
  },
  verificationSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  verificationLabel: {
    ...Typography.caption,
  },
  verificationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  verificationText: {
    ...Typography.caption,
    fontWeight: "600",
  },
  notesBox: {
    padding: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  notesText: {
    ...Typography.body,
    fontStyle: "italic",
  },
  verificationNotesLabel: {
    ...Typography.caption,
    fontWeight: "600",
    marginBottom: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing["3xl"],
    paddingTop: Spacing["5xl"],
  },
  emptyTitle: {
    ...Typography.heading,
    textAlign: "center",
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    ...Typography.body,
    textAlign: "center",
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
    marginBottom: Spacing.xs,
  },
  modalSubtitle: {
    ...Typography.body,
    textAlign: "center",
    marginBottom: Spacing.xl,
  },
  usbcButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
  },
  usbcButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  sectionLabel: {
    ...Typography.caption,
    marginBottom: Spacing.sm,
  },
  statusGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  notesInput: {
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
    minHeight: 60,
    textAlignVertical: "top",
  },
  statusOption: {
    flex: 1,
    minWidth: "45%",
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  statusOptionText: {
    ...Typography.body,
    fontWeight: "500",
  },
  modalActions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  cancelButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    alignItems: "center",
  },
  confirmButton: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  confirmButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  computeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  computeButtonText: {
    fontSize: 13,
    fontWeight: "500",
  },
});
