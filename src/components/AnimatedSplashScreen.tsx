import React, { useEffect } from "react";
import { StyleSheet, useColorScheme, View } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  runOnJS,
} from "react-native-reanimated";

interface AnimatedSplashScreenProps {
  onAnimationEnd: () => void;
}

export function AnimatedSplashScreen({ onAnimationEnd }: AnimatedSplashScreenProps) {
  const colorScheme = useColorScheme();

  // Animation values
  const logoScale = useSharedValue(0.7);
  const logoOpacity = useSharedValue(0);
  const screenOpacity = useSharedValue(1);

  const isDark = colorScheme === "dark";
  const backgroundColor = isDark ? "#1B2A4C" : "#FAF7F1";

  const logoSource = isDark
    ? require("../../assets/images/pg-quick-dark-logo.png")
    : require("../../assets/images/pg-quick-light-logo.png");

  useEffect(() => {
    // 1. Fade and scale in the logo
    logoOpacity.value = withTiming(1, { duration: 600 });
    logoScale.value = withTiming(1, { duration: 600 });

    // 2. Wait, then fade out the screen and trigger completion callback
    screenOpacity.value = withDelay(
      1200,
      withTiming(0, { duration: 400 }, (finished) => {
        if (finished) {
          runOnJS(onAnimationEnd)();
        }
      })
    );
  }, [logoOpacity, logoScale, screenOpacity, onAnimationEnd]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const containerStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        containerStyle,
        { backgroundColor, zIndex: 99999 },
      ]}
    >
      <View style={styles.centerContainer}>
        <Animated.Image
          source={logoSource}
          style={[styles.logo, logoStyle]}
          resizeMode="contain"
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 260,
    height: 120,
  },
});
