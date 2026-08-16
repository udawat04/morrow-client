import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../src/auth/auth-context";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  
  return (
    <ScrollView
      className="flex-1 bg-parchment"
      contentContainerClassName="p-5 pb-10"
    >
      <View className="items-center mb-6">
        <View className="w-24 h-24 rounded-full bg-ink items-center justify-center border-2 border-slate/10 shadow-sm">
          <Text className="font-fraunces text-3xl font-bold text-parchment">
            {(user?.name || "O").charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text className="font-fraunces text-2xl text-ink font-bold mt-4">
          {user?.name || "Owner"}
        </Text>
        <Text className="font-inter text-slate text-xs mt-1 uppercase tracking-wider font-semibold">
          PG Owner Account
        </Text>
      </View>

      <View className="bg-white rounded-3xl border border-slate/10 p-5 mb-6 shadow-sm">
        <Text className="font-fraunces text-base text-ink mb-3 border-b border-slate/5 pb-2">
          Contact Details
        </Text>
        <View className="flex-row items-center gap-3 py-2">
          <Ionicons name="mail-outline" size={18} color="#5B6478" />
          <Text className="font-inter text-ink text-sm flex-1">{user?.email}</Text>
        </View>
        {user?.phone ? (
          <View className="flex-row items-center gap-3 py-2">
            <Ionicons name="call-outline" size={18} color="#5B6478" />
            <Text className="font-inter text-ink text-sm flex-1">{user.phone}</Text>
          </View>
        ) : null}
      </View>

      <View className="bg-white rounded-3xl border border-slate/10 p-2 mb-6 shadow-sm">
        <MenuRow
          title="Payment History"
          description="View month-wise PG rent collections"
          icon="receipt-outline"
          onPress={() => router.push("/pg-owner/rent/payment-history")}
        />
        <MenuRow
          title="Rooms Management"
          description="Manage room capacity and occupancy"
          icon="business-outline"
          onPress={() => router.push("/pg-owner/(tabs)/rooms")}
        />
        <MenuRow
          title="Expense Categories"
          description="Edit and view spending categories"
          icon="folder-open-outline"
          onPress={() => router.push("/pg-owner/expenses/categories")}
        />
        <MenuRow
          title="Expense Products"
          description="Frequently purchased items list"
          icon="pricetags-outline"
          onPress={() => router.push("/pg-owner/expenses/products")}
        />
      </View>

      <Pressable
        onPress={logout}
        className="h-14 rounded-2xl border border-rust/35 flex-row items-center justify-center gap-2 active:bg-rose-50"
      >
        <Ionicons name="log-out-outline" size={18} color="#C1502E" />
        <Text className="font-inter font-bold text-rust text-sm">Logout Account</Text>
      </Pressable>
    </ScrollView>
  );
}

function MenuRow({
  title,
  description,
  icon,
  onPress,
}: {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="p-4 flex-row items-center justify-between border-b border-slate/5 last:border-b-0 active:opacity-85"
    >
      <View className="flex-row items-center flex-1 mr-3">
        <View className="w-9 h-9 rounded-xl bg-slate-50 border border-slate/10 items-center justify-center mr-3">
          <Ionicons name={icon} size={18} color="#1B2A4C" />
        </View>
        <View className="flex-1">
          <Text className="font-inter font-bold text-ink text-sm">{title}</Text>
          <Text className="font-inter text-slate text-xs mt-0.5" numberOfLines={1}>
            {description}
          </Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#5B6478" />
    </Pressable>
  );
}
