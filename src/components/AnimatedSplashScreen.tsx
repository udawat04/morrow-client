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

  // Animation values - start at full scale and opacity to seamlessly continue from the native splash screen
  const logoScale = useSharedValue(1);
  const logoOpacity = useSharedValue(1);
  const screenOpacity = useSharedValue(1);

  const isDark = colorScheme === "dark";
  const backgroundColor = isDark ? "#1B2A4C" : "#FAF7F1";

  const logoSource = isDark
    ? require("../../assets/images/pg-quick-dark-logo.png")
    : require("../../assets/images/pg-quick-light-logo.png");

  useEffect(() => {
    // Smoothly fade out the splash screen after a short hold to reveal the app
    screenOpacity.value = withDelay(
      700,
      withTiming(0, { duration: 350 }, (finished) => {
        if (finished) {
          runOnJS(onAnimationEnd)();
        }
      })
    );
  }, [screenOpacity, onAnimationEnd]);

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
