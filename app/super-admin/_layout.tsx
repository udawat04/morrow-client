import { Stack } from "expo-router";

export default function SuperAdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: "Back",
        headerBackButtonDisplayMode: "generic",

        headerStyle: {
          backgroundColor: "#FAF7F1",
        },

        headerTintColor: "#1B2A4C",

        headerTitleStyle: {
          fontFamily: "System",
          fontWeight: "600",
        },

        headerShadowVisible: false,

        contentStyle: {
          backgroundColor: "#FAF7F1",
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
