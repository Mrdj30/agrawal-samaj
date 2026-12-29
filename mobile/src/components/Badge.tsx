import React from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import { colors, fonts, radius } from "@/theme/tokens";

export type BadgeVariant =
  | "success"
  | "saffron"
  | "primary"
  | "danger"
  | "neutral";

export function Badge({
  label,
  variant = "primary",
  style,
}: {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.base, variantStyles[variant], style]}>
      <Text style={[styles.text, textStyles[variant]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
  },
});

const variantStyles = StyleSheet.create({
  success: {
    backgroundColor: colors.successTint,
    borderColor: colors.successBorder,
  },
  saffron: {
    backgroundColor: colors.saffronTint,
    borderColor: colors.saffronBorder,
  },
  primary: {
    backgroundColor: colors.tint,
    borderColor: colors.tintBorder,
  },
  danger: {
    backgroundColor: colors.dangerTint,
    borderColor: colors.dangerBorder,
  },
  neutral: {
    backgroundColor: colors.neutralTint,
    borderColor: colors.border,
  },
});

const textStyles = StyleSheet.create({
  success: { color: colors.success },
  saffron: { color: colors.saffronText },
  primary: { color: colors.primary },
  danger: { color: colors.danger },
  neutral: { color: colors.muted },
});
