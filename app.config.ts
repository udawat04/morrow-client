import type { ExpoConfig } from "expo/config";

const variant = process.env.APP_VARIANT ?? "production";

const isPreview = variant === "preview";

const config: ExpoConfig = {
  name: isPreview ? "PG Quick Preview" : "PG Quick",

  slug: "pg-quick-manager",

  version: "1.0.0",

  orientation: "portrait",

  icon: "./assets/images/pg-quick-light-appicon.png",

  scheme: isPreview ? "pgquickmanager-preview" : "pgquickmanager",

  userInterfaceStyle: "automatic",

  splash: {
    backgroundColor: "#FAF7F1",
    image: "./assets/images/pg-quick-light-logo.png",
    resizeMode: "contain",

    dark: {
      backgroundColor: "#1B2A4C",
      image: "./assets/images/pg-quick-dark-logo.png",
      resizeMode: "contain",
    },
  },

  ios: {
    icon: "./assets/images/pg-quick-light-appicon.png",
    bundleIdentifier: isPreview ? "com.pgquickmanager.app.preview" : "com.pgquickmanager.app",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false
    }
  },

  android: {
    package: isPreview ? "com.pgquickmanager.app.preview" : "com.pgquickmanager.app",

    adaptiveIcon: {
      backgroundColor: "#FAF7F1",
      foregroundImage: "./assets/images/pg-quick-light-appicon.png",
    },

    predictiveBackGestureEnabled: false,
  },

  web: {
    output: "static",
    favicon: "./assets/images/favicon.png",
  },

  plugins: [
    "expo-router",
    "expo-image",
    "expo-web-browser",

    [
      "expo-splash-screen",
      {
        backgroundColor: "#FAF7F1",
        image: "./assets/images/pg-quick-light-logo.png",
        imageWidth: 200,
        resizeMode: "contain",

        dark: {
          backgroundColor: "#1B2A4C",
          image: "./assets/images/pg-quick-dark-logo.png",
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
          "Allow PG Quick to access photos for PG and member documents.",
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
      projectId: "fff04a19-ce64-4951-9d41-e2a89f386df8",
    },
  },

  runtimeVersion: {
    policy: "appVersion",
  },

  updates: {
    url: "https://u.expo.dev/fff04a19-ce64-4951-9d41-e2a89f386df8",
    checkAutomatically: "ON_LOAD",
    fallbackToCacheTimeout: 5000,
  },
};

export default config;
