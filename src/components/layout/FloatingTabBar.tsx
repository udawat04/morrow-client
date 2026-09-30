import React from "react";
import { View, StyleSheet, Platform } from "react-native";
import { BottomTabBar, BottomTabBarProps } from "expo-router/tabs";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";

export interface FloatingTabBarProps extends BottomTabBarProps {
  fadeColor?: string;
}

function parseColor(colorStr: string): { r: number; g: number; b: number; a: number } {
  if (colorStr.startsWith("#")) {
    const hex = colorStr.replace("#", "");
    if (hex.length === 6) {
      return {
        r: parseInt(hex.substring(0, 2), 16),
        g: parseInt(hex.substring(2, 4), 16),
        b: parseInt(hex.substring(4, 6), 16),
        a: 0.95,
      };
    }
  }
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (match) {
    return {
      r: parseInt(match[1], 10),
      g: parseInt(match[2], 10),
      b: parseInt(match[3], 10),
      a: match[4] ? parseFloat(match[4]) : 0.95,
    };
  }
  return { r: 248, g: 250, b: 252, a: 0.95 };
}

export function FloatingTabBar({
  fadeColor = "rgba(248, 250, 252, 0.95)",
  ...props
}: FloatingTabBarProps) {
  const insets = props.insets;
  const bottomGap = (insets.bottom > 0 ? insets.bottom : 0) + 12;
  const overlayHeight = Math.max(120, bottomGap + 64 + 32);

  const { r, g, b, a } = parseColor(fadeColor);

  const gradientColors =
    Platform.OS === "android"
      ? ([
          `rgba(${r}, ${g}, ${b}, 0)`,
          `rgba(${r}, ${g}, ${b}, 0.55)`,
          `rgba(${r}, ${g}, ${b}, 0.9)`,
          `rgba(${r}, ${g}, ${b}, 1)`,
        ] as const)
      : ([
          `rgba(${r}, ${g}, ${b}, 0)`,
          `rgba(${r}, ${g}, ${b}, ${(a * 0.25).toFixed(2)})`,
          `rgba(${r}, ${g}, ${b}, ${(a * 0.65).toFixed(2)})`,
          `rgba(${r}, ${g}, ${b}, ${a})`,
        ] as const);

  return (
    <View pointerEvents="box-none" style={[styles.container, { height: overlayHeight }]}>
      {/* Layer 2: Fixed Telegram-Style Bottom Overlay (Full Width, non-interactive) */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {Platform.OS === "ios" && (
          <View style={[StyleSheet.absoluteFill, styles.blurWrapper]}>
            <BlurView
              tint="light"
              intensity={18}
              style={StyleSheet.absoluteFill}
            />
          </View>
        )}
        <LinearGradient
          colors={gradientColors}
          locations={[0, 0.32, 0.68, 1]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* Layer 3: Floating Tab Bar */}
      <BottomTabBar {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  blurWrapper: {
    top: 24, // starts smoothly without a hard boundary at top
  },
});
