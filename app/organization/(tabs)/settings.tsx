import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../../../src/auth/auth-context";
import { getCurrentOrganization } from "../../../src/api/organization.api";

export default function OrganizationSettingsScreen() {
  const { user, logout } = useAuth();
  const [org, setOrg] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    getCurrentOrganization()
      .then(setOrg)
      .catch((err) => console.error("Failed to load org details:", err))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <ScrollView className="flex-1 bg-parchment" contentContainerClassName="px-5 pt-12 pb-20">
      {/* Header */}
      <View className="mb-6">
        <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
          Organization Profile
        </Text>
        <Text className="font-fraunces text-3xl text-ink mt-1">Settings</Text>
      </View>

      {isLoading ? (
        <View className="py-12 items-center">
          <ActivityIndicator size="large" color="#1B2A4C" />
        </View>
      ) : (
        <>
          {/* Org Card */}
          <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
            <View className="flex-row items-center gap-4 mb-4">
              <View className="w-16 h-16 rounded-full bg-ink items-center justify-center">
                <Text className="font-fraunces text-2xl text-gold font-bold">
                  {org?.name ? org.name.substring(0, 2).toUpperCase() : "ORG"}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-fraunces text-xl text-ink font-bold">{org?.name || "Organization"}</Text>
                <Text className="font-inter text-slate text-xs mt-0.5">
                  Owner: {org?.ownerName || user?.name}
                </Text>
                <View className="bg-forest/10 px-2.5 py-0.5 rounded-full self-start mt-2 border border-forest/30">
                  <Text className="font-inter font-bold text-[10px] text-forest uppercase tracking-wider">
                    {org?.status || "ACTIVE"}
                  </Text>
                </View>
              </View>
            </View>

            <View className="pt-3 border-t border-slate/10 gap-2">
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-slate">Owner Email</Text>
                <Text className="font-inter font-bold text-xs text-ink">{org?.ownerEmail || user?.email}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-slate">Owner Phone</Text>
                <Text className="font-inter font-bold text-xs text-ink">{org?.ownerPhone || user?.phone || "N/A"}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-slate">Created On</Text>
                <Text className="font-inter font-bold text-xs text-ink">
                  {org?.createdAt ? new Date(org.createdAt).toLocaleDateString() : "N/A"}
                </Text>
              </View>
            </View>
          </View>

          {/* User Account Info */}
          <View className="bg-white rounded-3xl p-5 border border-slate/15 mb-6 shadow-sm">
            <Text className="font-fraunces text-lg text-ink mb-3">Logged in Account</Text>

            <View className="flex-row justify-between py-2 border-b border-slate/10">
              <Text className="font-inter text-xs text-slate">Role</Text>
              <Text className="font-inter font-bold text-xs text-ink">{user?.role}</Text>
            </View>
            <View className="flex-row justify-between py-2 border-b border-slate/10">
              <Text className="font-inter text-xs text-slate">Name</Text>
              <Text className="font-inter font-bold text-xs text-ink">{user?.name}</Text>
            </View>
            <View className="flex-row justify-between py-2">
              <Text className="font-inter text-xs text-slate">Email</Text>
              <Text className="font-inter font-bold text-xs text-ink">{user?.email}</Text>
            </View>
          </View>

          {/* Logout */}
          <Pressable
            onPress={logout}
            className="h-14 rounded-2xl bg-rust/10 border border-rust/30 items-center justify-center flex-row gap-2"
          >
            <Ionicons name="log-out-outline" size={20} color="#C1502E" />
            <Text className="font-inter font-bold text-sm text-rust">Sign Out</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
