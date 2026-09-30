import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { Fraunces_400Regular, Fraunces_500Medium, Fraunces_600SemiBold, Fraunces_700Bold } from "@expo-google-fonts/fraunces";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { IBMPlexMono_400Regular, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono";
import { useEffect, useState } from "react";
import { useColorScheme, View } from "react-native";
import { AuthProvider, useAuth } from "../src/auth/auth-context";
import { QueryProvider } from "../src/providers/query-provider";
import { ToastProvider } from "../src/components/ui/Toast";
import { AnimatedSplashScreen } from "../src/components/AnimatedSplashScreen";
import * as Updates from "expo-updates";
import { configureReanimatedLogger, ReanimatedLogLevel } from "react-native-reanimated";
import "../global.css";

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Fraunces: Fraunces_400Regular,
    FrauncesMedium: Fraunces_500Medium,
    FrauncesSemiBold: Fraunces_600SemiBold,
    FrauncesBold: Fraunces_700Bold,
    Inter: Inter_400Regular,
    InterMedium: Inter_500Medium,
    InterSemiBold: Inter_600SemiBold,
    InterBold: Inter_700Bold,
    IBMPlexMono: IBMPlexMono_400Regular,
    IBMPlexMonoMedium: IBMPlexMono_500Medium,
    IBMPlexMonoSemiBold: IBMPlexMono_600SemiBold,
  });

  if (!fontsLoaded) return null;

  return (
    <QueryProvider>
      <AuthProvider>
        <AppContent fontsLoaded={fontsLoaded} colorScheme={colorScheme} />
      </AuthProvider>
    </QueryProvider>
  );
}

function AppContent({ fontsLoaded, colorScheme }: { fontsLoaded: boolean; colorScheme: any }) {
  const { isLoading } = useAuth();
  const [animationComplete, setAnimationComplete] = useState(false);

  useEffect(() => {
    // Hide native splash screen once the custom animated splash mounts
    if (fontsLoaded && !isLoading) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, isLoading]);

  useEffect(() => {
    async function checkForUpdates() {
      if (__DEV__) return;
      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch (error) {
        console.log("OTA update check error:", error);
      }
    }

    void checkForUpdates();
  }, []);

  if (isLoading) return null;

  return (
    <View className="flex-1">
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <ToastProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="pg-owner" />
            <Stack.Screen name="organization" />
            <Stack.Screen name="super-admin" />
          </Stack>
          <StatusBar style="dark" />
        </ToastProvider>
      </ThemeProvider>

      {!animationComplete && (
        <AnimatedSplashScreen onAnimationEnd={() => setAnimationComplete(true)} />
      )}
    </View>
  );
}

