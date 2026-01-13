import React, { useState } from "react";
import { View, StyleSheet, FlatList, TextInput, Alert, ActivityIndicator, Pressable } from "react-native";
import { useRoute } from "@react-navigation/native";
import type { RouteProp } from "@react-navigation/native";
import { useHeaderHeight } from "@react-navigation/elements";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Spacing, BorderRadius, Typography, Shadows } from "@/constants/theme";
import { useTheme } from "@/hooks/useTheme";
import { useEventStandings, useEventEntries, useUpdateStandingPayout } from "@/lib/api";
import type { EventStanding } from "@/lib/types";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type RouteProps = RouteProp<RootStackParamList, "PayoutManagement">;

interface PayoutRowProps {
  standing: EventStanding;
  onUpdatePayout: (standingId: string, amount: string | null, isPaid: boolean) => void;
  isSaving: boolean;
}

function PayoutRow({ standing, onUpdatePayout, isSaving }: PayoutRowProps) {
  const { theme } = useTheme();
  const [prizeAmount, setPrizeAmount] = useState(standing.prizeAmount || "");
  const [isPaid, setIsPaid] = useState(standing.isPaid);
  const [hasChanges, setHasChanges] = useState(false);

  const bowlerName = standing.registration?.bowlerName || "Unknown Bowler";

  const handleAmountChange = (text: string) => {
    setPrizeAmount(text);
    setHasChanges(true);
  };

  const handleTogglePaid = () => {
    setIsPaid(!isPaid);
    setHasChanges(true);
  };

  const handleSave = () => {
    onUpdatePayout(standing.id, prizeAmount || null, isPaid);
    setHasChanges(false);
  };

  const getMedalColor = (pos: number) => {
    if (pos === 1) return "#FFD700";
    if (pos === 2) return "#C0C0C0";
    if (pos === 3) return "#CD7F32";
    return null;
  };

  const medalColor = getMedalColor(standing.position);

  return (
    <View style={[styles.payoutRow, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={styles.rowHeader}>
        <View style={[styles.positionBadge, medalColor ? { backgroundColor: medalColor + "30" } : { backgroundColor: theme.backgroundTertiary }]}>
          {medalColor ? (
            <Feather name="award" size={16} color={medalColor} />
          ) : (
            <ThemedText style={styles.positionText}>{standing.position}</ThemedText>
          )}
        </View>
        <View style={styles.bowlerInfo}>
          <ThemedText style={styles.bowlerName} numberOfLines={1}>{bowlerName}</ThemedText>
          <ThemedText style={[styles.scoreText, { color: theme.textSecondary }]}>
            Total: {standing.grandTotal}
          </ThemedText>
        </View>
      </View>

      <View style={styles.payoutInputRow}>
        <View style={styles.amountInputContainer}>
          <ThemedText style={[styles.dollarSign, { color: theme.textSecondary }]}>$</ThemedText>
          <TextInput
            style={[styles.amountInput, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
            value={prizeAmount}
            onChangeText={handleAmountChange}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={theme.textSecondary}
          />
        </View>

        <Pressable onPress={handleTogglePaid} style={styles.paidToggle}>
          <View style={[
            styles.checkbox,
            { borderColor: isPaid ? theme.success : theme.border },
            isPaid && { backgroundColor: theme.success }
          ]}>
            {isPaid ? <Feather name="check" size={14} color="#fff" /> : null}
          </View>
          <ThemedText style={[styles.paidLabel, { color: isPaid ? theme.success : theme.textSecondary }]}>
            Paid
          </ThemedText>
        </Pressable>

        {hasChanges ? (
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="check" size={16} color="#fff" />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export default function PayoutManagementScreen() {
  const route = useRoute<RouteProps>();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();

  const { eventId, eventName } = route.params;
  const { data: standings, isLoading } = useEventStandings(eventId);
  const { data: entries } = useEventEntries(eventId);
  const updatePayoutMutation = useUpdateStandingPayout(eventId);

  const standingsWithRegistration = (standings || []).map(s => {
    const entry = entries?.find(e => e.id === s.entryId);
    return {
      ...s,
      entry,
      registration: entry?.registration,
    };
  });

  const handleUpdatePayout = async (standingId: string, prizeAmount: string | null, isPaid: boolean) => {
    try {
      await updatePayoutMutation.mutateAsync({ standingId, prizeAmount, isPaid });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error: any) {
      Alert.alert("Error", error.message);
    }
  };

  const totalPrizes = standingsWithRegistration
    .reduce((sum, s) => sum + (s.prizeAmount ? parseFloat(s.prizeAmount) : 0), 0);
  const paidCount = standingsWithRegistration.filter(s => s.isPaid).length;
  const totalWithPrize = standingsWithRegistration.filter(s => s.prizeAmount).length;

  if (isLoading) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.header, { paddingTop: headerHeight + Spacing.md }]}>
        <ThemedText style={styles.eventTitle}>{eventName}</ThemedText>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <ThemedText style={[styles.summaryLabel, { color: theme.textSecondary }]}>Total Prizes</ThemedText>
            <ThemedText style={[styles.summaryValue, { color: theme.primary }]}>${totalPrizes.toFixed(2)}</ThemedText>
          </View>
          <View style={styles.summaryItem}>
            <ThemedText style={[styles.summaryLabel, { color: theme.textSecondary }]}>Paid Out</ThemedText>
            <ThemedText style={[styles.summaryValue, { color: theme.success }]}>{paidCount}/{totalWithPrize}</ThemedText>
          </View>
        </View>
      </View>

      <FlatList
        data={standingsWithRegistration}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PayoutRow
            standing={item}
            onUpdatePayout={handleUpdatePayout}
            isSaving={updatePayoutMutation.isPending}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Feather name="users" size={40} color={theme.textSecondary} />
            <ThemedText style={[styles.emptyText, { color: theme.textSecondary }]}>
              No standings yet. Enter scores first to manage payouts.
            </ThemedText>
          </View>
        }
      />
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
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  eventTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: "row",
    gap: Spacing.xl,
  },
  summaryItem: {},
  summaryLabel: {
    ...Typography.caption,
  },
  summaryValue: {
    ...Typography.subheading,
    fontWeight: "700",
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  payoutRow: {
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  rowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  positionBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  positionText: {
    ...Typography.body,
    fontWeight: "700",
  },
  bowlerInfo: {
    flex: 1,
  },
  bowlerName: {
    ...Typography.body,
    fontWeight: "600",
  },
  scoreText: {
    ...Typography.caption,
    marginTop: 2,
  },
  payoutInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  amountInputContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  dollarSign: {
    ...Typography.body,
    fontWeight: "600",
    marginRight: Spacing.sm,
  },
  amountInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    ...Typography.body,
  },
  paidToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  paidLabel: {
    ...Typography.caption,
    fontWeight: "600",
  },
  saveBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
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
});
