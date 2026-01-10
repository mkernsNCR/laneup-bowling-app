import React, { useState } from "react";
import { View, StyleSheet, Pressable, Platform, Modal } from "react-native";
import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Typography } from "@/constants/theme";

interface DatePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

export function DatePicker({ value, onChange, placeholder = "Select date", minimumDate, maximumDate }: DatePickerProps) {
  const { theme } = useTheme();
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(value || new Date());

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      if (event.type === "set" && selectedDate) {
        onChange(selectedDate);
      }
    } else {
      if (selectedDate) {
        setTempDate(selectedDate);
      }
    }
  };

  const handleConfirm = () => {
    onChange(tempDate);
    setShowPicker(false);
  };

  const handleCancel = () => {
    setTempDate(value || new Date());
    setShowPicker(false);
  };

  const formatDisplayDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <View>
      <Pressable
        onPress={() => {
          setTempDate(value || new Date());
          setShowPicker(true);
        }}
        style={[
          styles.inputButton,
          { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
        ]}
      >
        <ThemedText style={[styles.inputText, !value && { color: theme.textSecondary }]}>
          {value ? formatDisplayDate(value) : placeholder}
        </ThemedText>
        <Feather name="calendar" size={20} color={theme.textSecondary} />
      </Pressable>

      {Platform.OS === "ios" ? (
        <Modal visible={showPicker} transparent animationType="fade">
          <Pressable style={styles.modalOverlay} onPress={handleCancel}>
            <View style={[styles.modalContent, { backgroundColor: theme.backgroundSecondary }]}>
              <View style={styles.modalHeader}>
                <Pressable onPress={handleCancel} hitSlop={16}>
                  <ThemedText style={[styles.modalButton, { color: theme.textSecondary }]}>Cancel</ThemedText>
                </Pressable>
                <ThemedText style={styles.modalTitle}>Select Date</ThemedText>
                <Pressable onPress={handleConfirm} hitSlop={16}>
                  <ThemedText style={[styles.modalButton, { color: theme.primary }]}>Done</ThemedText>
                </Pressable>
              </View>
              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={handleChange}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                themeVariant="dark"
                style={styles.picker}
              />
            </View>
          </Pressable>
        </Modal>
      ) : showPicker ? (
        <DateTimePicker
          value={value || new Date()}
          mode="date"
          display="default"
          onChange={handleChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputButton: {
    height: Spacing.inputHeight,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  inputText: {
    ...Typography.body,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingBottom: Spacing["3xl"],
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  modalTitle: {
    ...Typography.subheading,
  },
  modalButton: {
    ...Typography.body,
    fontWeight: "600",
  },
  picker: {
    height: 200,
  },
});
