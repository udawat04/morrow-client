import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { useAuth } from "../../src/auth/auth-context";

export default function SuperAdminLayout() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "SUPER_ADMIN")) {
      router.replace("/login");
    }
  }, [user, isLoading]);

  if (isLoading || !user || user.role !== "SUPER_ADMIN") {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: "Back",
        headerBackButtonDisplayMode: "generic",

        headerStyle: {
          backgroundColor: "#FFFFFF",
        },

        headerTintColor: "#0F172A",

        headerTitleStyle: {
          fontFamily: "System",
          fontWeight: "700",
          fontSize: 16,
        },

        headerShadowVisible: false,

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

      <Stack.Screen
        name="approvals"
        options={{
          title: "Payment Approvals",
        }}
      />

      <Stack.Screen
        name="tenants/index"
        options={{
          title: "Tenants",
        }}
      />

      <Stack.Screen
        name="users/index"
        options={{
          title: "Users",
        }}
      />

      <Stack.Screen
        name="pgs/[id]/index"
        options={{
          title: "PG Details",
        }}
      />

      <Stack.Screen
        name="pgs/[id]/members"
        options={{
          title: "PG Members",
        }}
      />

      <Stack.Screen
        name="pgs/[id]/rent"
        options={{
          title: "PG Rent",
        }}
      />

      <Stack.Screen
        name="pgs/[id]/expenses"
        options={{
          title: "PG Expenses",
        }}
      />

      <Stack.Screen
        name="corrections/index"
        options={{
          title: "Corrections",
        }}
      />

      <Stack.Screen
        name="corrections/[id]"
        options={{
          title: "Correction Details",
        }}
      />

      <Stack.Screen
        name="audit-logs/index"
        options={{
          title: "Audit Logs",
        }}
      />

      <Stack.Screen
        name="audit-logs/[id]"
        options={{
          title: "Audit Log Details",
        }}
      />
    </Stack>
  );
}
