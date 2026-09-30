import type { ExpoConfig } from "expo/config";

const variant = process.env.APP_VARIANT ?? "production";

const isPreview = variant === "preview";

const config: ExpoConfig = {
  name: isPreview ? "Quick PG Preview" : "Quick PG",

  slug: "quick-pg",

  version: "1.0.0",

  orientation: "portrait",

  icon: "./assets/images/quickpg-light-app-icon.png",

  scheme: isPreview ? "quickpgmanager-preview" : "quickpgmanager",

  userInterfaceStyle: "automatic",

  ios: {
    icon: "./assets/images/quickpg-light-app-icon.png",
    bundleIdentifier: isPreview ? "com.quickpgmanager.app.preview" : "com.quickpgmanager.app",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false
    }
  },

  android: {
    package: isPreview ? "com.quickpgmanager.app.preview" : "com.quickpgmanager.app",

    adaptiveIcon: {
      backgroundColor: "#FAF7F1",
      foregroundImage: "./assets/images/quickpg-light-app-icon.png",
    },

    predictiveBackGestureEnabled: false,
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
        image: "./assets/images/quickpg-light-logo.png",
        imageWidth: 200,
        resizeMode: "contain",

        dark: {
          backgroundColor: "#1B2A4C",
          image: "./assets/images/quickpg-dark-logo.png",
          imageWidth: 200,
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
          "Allow Quick PG to access photos for PG and member documents.",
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
    policy: "appVersion",
  },

  updates: {
    url: "https://u.expo.dev/a5fb779c-d112-4970-87f7-b97dc0b42d55",
    checkAutomatically: "ON_LOAD",
    fallbackToCacheTimeout: 5000,
  },
};

export default config;
