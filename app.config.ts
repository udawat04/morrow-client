import type { ExpoConfig } from "expo/config";

const variant = process.env.APP_VARIANT ?? "production";

const isPreview = variant === "preview";

const config: ExpoConfig = {
  name: isPreview ? "Morrow Preview" : "Morrow",

  slug: "morrow",

  version: "1.0.0",

  orientation: "portrait",

  icon: "./assets/images/morrow-ligh-app-icon.png",

  scheme: isPreview ? "morrow-preview" : "morrow",

  userInterfaceStyle: "automatic",

  ios: {
    icon: "./assets/images/morrow-ligh-app-icon.png",

    bundleIdentifier: isPreview ? "com.morrow.app.preview" : "com.morrow.app",
  },

  android: {
    package: isPreview ? "com.morrow.app.preview" : "com.morrow.app",

    adaptiveIcon: {
      backgroundColor: "#FAF7F1",
      foregroundImage: "./assets/images/morrow-ligh-app-icon.png",
    },

    predictiveBackGestureEnabled: false,

    permissions: ["android.permission.RECORD_AUDIO"],
  },

  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },

  plugins: [
    "expo-router",

    [
      "expo-splash-screen",
      {
        backgroundColor: "#FAF7F1",
        image: "./assets/images/morrow-light-splash-screen.png",
        resizeMode: "contain",

        dark: {
          backgroundColor: "#1B2A4C",
          image: "./assets/images/morrow-dark-splash-screen.png",
          resizeMode: "contain",
        },
      },
    ],

    "expo-secure-store",

    "expo-font",

    [
      "expo-image-picker",
      {
        photosPermission:
          "Allow Morrow to access photos for PG and member documents.",
      },
    ],

    "@react-native-community/datetimepicker",
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },

  extra: {
    router: {},

    eas: {
      projectId: "a5fb779c-d112-4970-87f7-b97dc0b42d55",
    },
  },

  runtimeVersion: {
    policy: "fingerprint",
  },

  updates: {
    url: "https://u.expo.dev/a5fb779c-d112-4970-87f7-b97dc0b42d55",
    checkAutomatically: "ON_LOAD",
    fallbackToCacheTimeout: 5000,
  },
};

export default config;
