import React, { useEffect, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { AccessibilityInfo, Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "@/theme/tokens";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinKeypad({
  value,
  onChange,
  onComplete,
  onBiometricPress,
  showBiometric = false,
  disabled = false,
  errorShake,
}: {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (pin: string) => void;
  onBiometricPress?: () => void;
  showBiometric?: boolean;
  disabled?: boolean;
  errorShake?: boolean | number;
}) {
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!errorShake) return;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (reduced) return;
        Animated.sequence([
          Animated.timing(shakeX, { toValue: -7, duration: 50, useNativeDriver: true }),
          Animated.timing(shakeX, { toValue: 7, duration: 60, useNativeDriver: true }),
          Animated.timing(shakeX, { toValue: -5, duration: 55, useNativeDriver: true }),
          Animated.timing(shakeX, { toValue: 5, duration: 55, useNativeDriver: true }),
          Animated.timing(shakeX, { toValue: 0, duration: 45, useNativeDriver: true }),
        ]).start();
      })
      .catch(() => {});
  }, [errorShake, shakeX]);
  const pressDigit = (d: string) => {
    if (disabled || value.length >= 4) return;
    const next = value + d;
    onChange(next);
    if (next.length === 4) {
      onComplete?.(next);
    }
  };

  const pressBackspace = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.dots, { transform: [{ translateX: shakeX }] }]}>
        {[0, 1, 2, 3].map((idx) => (
          <View
            key={idx}
            style={[styles.dot, idx < value.length && styles.dotFilled]}
          />
        ))}
      </Animated.View>

      <View style={styles.grid}>
        {DIGITS.map((d) => (
          <Pressable
            key={d}
            disabled={disabled}
            onPress={() => pressDigit(d)}
            style={({ pressed }) => [
              styles.key,
              pressed && styles.keyPressed,
            ]}
          >
            <Text style={styles.keyText}>{d}</Text>
          </Pressable>
        ))}

        {/* Bottom-left: Fingerprint if available, otherwise Clear */}
        {showBiometric && onBiometricPress ? (
          <Pressable
            disabled={disabled}
            onPress={onBiometricPress}
            accessibilityLabel="Unlock with fingerprint"
            style={({ pressed }) => [
              styles.keyGhost,
              pressed && styles.keyPressed,
            ]}
          >
            <Ionicons name="finger-print" size={28} color={colors.primary} />
          </Pressable>
        ) : (
          <Pressable
            disabled={disabled || value.length === 0}
            onPress={() => onChange("")}
            style={({ pressed }) => [
              styles.keyGhost,
              pressed && styles.keyPressed,
            ]}
          >
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
        )}

        <Pressable
          disabled={disabled}
          onPress={() => pressDigit("0")}
          style={({ pressed }) => [styles.key, pressed && styles.keyPressed]}
        >
          <Text style={styles.keyText}>0</Text>
        </Pressable>

        <Pressable
          disabled={disabled || value.length === 0}
          onPress={pressBackspace}
          accessibilityLabel="Delete digit"
          style={({ pressed }) => [
            styles.keyGhost,
            pressed && styles.keyPressed,
          ]}
        >
          <Ionicons name="backspace-outline" size={24} color={colors.ink} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 24, alignItems: "center" },
  dots: { flexDirection: "row", gap: 18 },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.controlBorder,
    backgroundColor: colors.surface,
  },
  dotFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  grid: {
    width: 264,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  key: {
    width: 78,
    height: 60,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  keyGhost: {
    width: 78,
    height: 60,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  keyPressed: {
    backgroundColor: colors.tint,
    borderColor: colors.primary,
  },
  keyText: {
    fontFamily: fonts.semibold,
    fontSize: 22,
    color: colors.ink,
  },
  clearText: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.muted,
  },
});
