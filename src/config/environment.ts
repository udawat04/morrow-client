import Constants from "expo-constants";
import { Platform } from "react-native";

export const PRODUCTION_API_URL = "https://morrow-server.onrender.com";

function resolveApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  // In production builds / OTA updates (when running outside local dev Metro server)
  if (!__DEV__) {
    // If an explicit remote production URL is configured (e.g. from EAS env), use it
    if (
      envUrl &&
      (envUrl.startsWith("https://") || envUrl.startsWith("http://")) &&
      !envUrl.includes("localhost") &&
      !envUrl.includes("127.0.0.1") &&
      !envUrl.includes("192.168.") &&
      !envUrl.includes("10.") &&
      !envUrl.includes("172.")
    ) {
      return envUrl.replace(/\/$/, "");
    }
    // Always fall back to the live production server on Render
    return PRODUCTION_API_URL;
  }

  // Local development (__DEV__ === true)
  const hostUri = Constants.expoConfig?.hostUri;
  const hostIp = hostUri ? hostUri.split(":")[0] : null;

  if (envUrl && envUrl.length > 0) {
    if (hostIp && Platform.OS !== "web") {
      const isLocalhost =
        envUrl.includes("localhost") || envUrl.includes("127.0.0.1");
      const alreadyCorrect = envUrl.includes(hostIp);

      if (isLocalhost || !alreadyCorrect) {
        const portMatch = envUrl.match(/:(\d+)(?:\/|$)/);
        const port = portMatch ? portMatch[1] : "5000";
        return `http://${hostIp}:${port}`;
      }
    }
    return envUrl.replace(/\/$/, "");
  }

  if (hostIp) {
    return `http://${hostIp}:5000`;
  }

  if (Platform.OS === "android") {
    return "http://10.0.2.2:5000";
  }

  return "http://localhost:5000";
}

export const ENV = {
  API_URL: resolveApiUrl(),
} as const;

console.log("[ENV] API_URL resolved to:", ENV.API_URL);

