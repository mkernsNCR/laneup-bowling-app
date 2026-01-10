import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, ActivityIndicator } from "react-native";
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
import { useApplyOrganizer } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function OrganizerApplicationScreen() {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { refreshUser } = useAuth();
  const applyMutation = useApplyOrganizer();

  const [bowlingCenterName, setBowlingCenterName] = useState("");
  const [bowlingCenterLocation, setBowlingCenterLocation] = useState("");
  const [usbcNumber, setUsbcNumber] = useState("");
  const [websiteLink, setWebsiteLink] = useState("");

  const handleSubmit = async () => {
    if (!bowlingCenterName.trim()) {
      Alert.alert("Error", "Please enter your bowling center name");
      return;
    }
    if (!bowlingCenterLocation.trim()) {
      Alert.alert("Error", "Please enter the bowling center location");
      return;
    }

    try {
      await applyMutation.mutateAsync({
        bowlingCenterName: bowlingCenterName.trim(),
        bowlingCenterLocation: bowlingCenterLocation.trim(),
        usbcNumber: usbcNumber.trim() || undefined,
        websiteLink: websiteLink.trim() || undefined,
      });
      await refreshUser();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Application Submitted",
        "Thank you for applying! We'll review your application and get back to you soon.",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", error.message || "Failed to submit application");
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
        <View style={[styles.infoCard, { backgroundColor: theme.backgroundSecondary }, Shadows.card]}>
          <Feather name="info" size={20} color={theme.primary} />
          <View style={styles.infoContent}>
            <ThemedText style={styles.infoTitle}>Become a Verified Organizer</ThemedText>
            <ThemedText style={[styles.infoText, { color: theme.textSecondary }]}>
              Once approved, you'll be able to create and manage bowling tournaments on LaneUp.
            </ThemedText>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Bowling Center Name *</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g., Sunset Lanes"
              placeholderTextColor={theme.textSecondary}
              value={bowlingCenterName}
              onChangeText={setBowlingCenterName}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Bowling Center Location *</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="e.g., Los Angeles, CA"
              placeholderTextColor={theme.textSecondary}
              value={bowlingCenterLocation}
              onChangeText={setBowlingCenterLocation}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>USBC Membership Number (optional)</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="Your USBC ID"
              placeholderTextColor={theme.textSecondary}
              value={usbcNumber}
              onChangeText={setUsbcNumber}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText style={styles.label}>Website or Flyer Link (optional)</ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
              placeholder="https://..."
              placeholderTextColor={theme.textSecondary}
              value={websiteLink}
              onChangeText={setWebsiteLink}
              keyboardType="url"
              autoCapitalize="none"
            />
          </View>

          <Button
            title={applyMutation.isPending ? "" : "Submit Application"}
            onPress={handleSubmit}
            disabled={applyMutation.isPending}
            style={{ marginTop: Spacing.lg }}
          >
            {applyMutation.isPending ? <ActivityIndicator color="#fff" /> : null}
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
  content: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xl,
  },
  infoCard: {
    flexDirection: "row",
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    ...Typography.subheading,
    marginBottom: Spacing.xs,
  },
  infoText: {
    ...Typography.body,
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
});
