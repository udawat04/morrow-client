import { Stack, router } from "expo-router";
import { useEffect } from "react";
import { useAuth } from "../../src/auth/auth-context";

export default function PGOwnerLayout() {
  const { user, isLoading } = useAuth();

  const isAllowed =
    user?.role === "PG_OWNER" ||
    user?.role === "ORGANIZATION_OWNER" ||
    user?.role === "PG_MANAGER";

  useEffect(() => {
    if (!isLoading && (!user || !isAllowed)) {
      router.replace("/login");
    }
  }, [user, isLoading, isAllowed]);

  if (isLoading || !user || !isAllowed) {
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
        headerTitleStyle: { fontFamily: "System", fontWeight: "700", fontSize: 16 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: "#F8FAFC" },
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
      <Stack.Screen name="plans" options={{ title: "Subscription Plans" }} />
      <Stack.Screen name="rooms/index" options={{ title: "Rooms" }} />
      <Stack.Screen name="rooms/add" options={{ title: "Add Room" }} />
      <Stack.Screen name="rooms/[id]" options={{ title: "Room Details" }} />
      <Stack.Screen name="rooms/[id]/edit" options={{ title: "Edit Room" }} />
      <Stack.Screen name="members/index" options={{ title: "Members" }} />
      <Stack.Screen name="members/add" options={{ title: "Add Member" }} />
      <Stack.Screen name="members/history" options={{ title: "Member History" }} />
      <Stack.Screen name="members/[id]/index" options={{ title: "Member Details" }} />
      <Stack.Screen name="members/[id]/edit" options={{ title: "Edit Member" }} />
      <Stack.Screen name="members/[id]/checkout" options={{ title: "Checkout Member" }} />
      <Stack.Screen name="members/[id]/rent" options={{ title: "Member Rent" }} />
      <Stack.Screen name="rent/index" options={{ title: "Rent" }} />
      <Stack.Screen name="rent/[id]" options={{ title: "Rent Details" }} />
      <Stack.Screen name="rent/payment" options={{ title: "Record Payment" }} />
      <Stack.Screen name="rent/payment-history" options={{ title: "Payment History" }} />
      <Stack.Screen name="rent/month-wise" options={{ title: "Month-wise Rent" }} />
      <Stack.Screen name="rent/month/[yearMonth]" options={{ title: "Month Details" }} />
      <Stack.Screen name="expenses/index" options={{ title: "Expenses" }} />
      <Stack.Screen name="expenses/add" options={{ title: "Add Expense" }} />
      <Stack.Screen name="expenses/edit" options={{ title: "Edit Expense" }} />
      <Stack.Screen name="expenses/history" options={{ title: "Expense History" }} />
      <Stack.Screen name="expenses/categories" options={{ title: "Categories", headerShown: false }} />
      <Stack.Screen name="expenses/products" options={{ title: "Products", headerShown: false }} />
      <Stack.Screen name="expenses/[id]" options={{ title: "Expense Details" }} />
    </Stack>
  );
}
