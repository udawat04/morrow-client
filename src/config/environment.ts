const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!API_URL) {
  throw new Error("EXPO_PUBLIC_API_URL is not configured. Add it to the Expo environment.");
}

export const ENV = { API_URL: API_URL.replace(/\/$/, "") } as const;
