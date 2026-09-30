import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { useAuth } from "../../src/auth/auth-context";

export default function OrganizationLayout() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "ORGANIZATION_OWNER")) {
      router.replace("/login");
    }
  }, [user, isLoading]);

  if (isLoading || !user || user.role !== "ORGANIZATION_OWNER") {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerBackTitle: "Back",
        headerBackButtonDisplayMode: "generic",
        contentStyle: {
          backgroundColor: "#F8FAFC",
        },
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
          title: "Back",
          headerBackTitle: "Back",
        }}
      />
    </Stack>
  );
}
