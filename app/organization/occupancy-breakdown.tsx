import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { getOrganizationDashboard, type OrganizationDashboardData } from "../../src/api/organization.api";
import { useAuth } from "../../src/auth/auth-context";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function OccupancyBreakdownScreen() {
  const { switchPg } = useAuth();
  const [data, setData] = useState<OrganizationDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getOrganizationDashboard()
      .then(setData)
      .catch((err) => console.error("Failed to load data:", err))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <View className="flex-1 bg-app-bg items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const pgs = data?.pgPerformance || [];
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 }}>
      {/* Header */}
      <View className="flex-row items-center justify-between mb-8">
        <Pressable
          onPress={() => router.back()}
          className="size-11 rounded-full bg-white items-center justify-center border border-card-border shadow-xs active:opacity-70"
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </Pressable>
        <View className="flex-1 px-4">
          <View className="flex-row items-center gap-2 mb-1">
            <View className="w-2 h-2 rounded-full bg-[#D97706]" />
            <Text className="font-inter font-bold text-[10px] uppercase tracking-widest text-text-secondary">
              Occupancy Breakdown
            </Text>
          </View>
          <Text className="font-fraunces text-2xl font-bold text-text-heading">Occupancy by PG</Text>
        </View>
      </View>

      <View className="gap-4">
        {pgs.map((pg) => (
          <Pressable
            key={pg.id}
            onPress={() => {
              switchPg(pg.id, pg.name);
              router.push("/pg-owner/(tabs)/rooms" as any);
            }}
            className="bg-white rounded-3xl p-5 border border-card-border shadow-xs flex-row items-center justify-between active:opacity-70"
          >
            <View>
              <Text className="font-inter font-bold text-lg text-text-heading">{pg.name}</Text>
              <View className="flex-row items-center gap-2 mt-2">
                <Text className="font-fraunces text-2xl font-black text-emerald-accent">{pg.occupancyPercentage}%</Text>
                <View>
                  <Text className="font-inter text-[10px] text-text-secondary uppercase tracking-wider font-bold">
                    {pg.activeMembers} Occupied
                  </Text>
                  <Text className="font-inter text-[10px] text-text-secondary uppercase tracking-wider font-bold">
                    {pg.totalRooms} Rooms
                  </Text>
                </View>
              </View>
            </View>
            <View className="size-10 rounded-full bg-brand-blue/10 items-center justify-center">
              <Ionicons name="bed-outline" size={20} color="#2563EB" />
            </View>
          </Pressable>
        ))}
        {pgs.length === 0 && (
          <Text className="font-inter text-center text-text-secondary mt-10">No PGs found.</Text>
        )}
      </View>
    </ScrollView>
    </View>
  );
}
