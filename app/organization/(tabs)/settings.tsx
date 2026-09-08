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
    <ScrollView className="flex-1 bg-app-bg" contentContainerClassName="px-5 pt-12 pb-20">
      {/* Header */}
      <View className="mb-6">
        <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
          Organization Profile
        </Text>
        <Text className="font-fraunces text-3xl font-bold text-text-heading mt-1">Settings</Text>
      </View>

      {isLoading ? (
        <View className="py-12 items-center">
          <ActivityIndicator size="large" color="#2563EB" />
        </View>
      ) : (
        <>
          {/* Org Card */}
          <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
            <View className="flex-row items-center gap-4 mb-4">
              <View className="w-16 h-16 rounded-2xl bg-brand-navy items-center justify-center">
                <Text className="font-fraunces text-2xl text-white font-bold">
                  {org?.name ? org.name.substring(0, 2).toUpperCase() : "ORG"}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-fraunces text-xl font-bold text-text-heading">{org?.name || "Organization"}</Text>
                <Text className="font-inter text-text-secondary text-xs mt-0.5">
                  Owner: {org?.ownerName || user?.name}
                </Text>
                <View className="bg-emerald-soft px-2.5 py-0.5 rounded-full self-start mt-2 border border-emerald-accent/20">
                  <Text className="font-inter font-bold text-[10px] text-emerald-accent uppercase tracking-wider">
                    {org?.status || "ACTIVE"}
                  </Text>
                </View>
              </View>
            </View>

            <View className="pt-3 border-t border-card-border gap-2">
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-text-secondary">Owner Email</Text>
                <Text className="font-inter font-semibold text-xs text-text-heading">{org?.ownerEmail || user?.email}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-text-secondary">Owner Phone</Text>
                <Text className="font-inter font-semibold text-xs text-text-heading">{org?.ownerPhone || user?.phone || "N/A"}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="font-inter text-xs text-text-secondary">Created On</Text>
                <Text className="font-inter font-semibold text-xs text-text-heading">
                  {org?.createdAt ? new Date(org.createdAt).toLocaleDateString() : "N/A"}
                </Text>
              </View>
            </View>
          </View>

          {/* User Account Info */}
          <View className="bg-white rounded-3xl p-5 border border-card-border mb-6 shadow-xs">
            <Text className="font-fraunces text-lg font-bold text-text-heading mb-3">Logged in Account</Text>

            <View className="flex-row justify-between py-2 border-b border-card-border">
              <Text className="font-inter text-xs text-text-secondary">Role</Text>
              <Text className="font-inter font-semibold text-xs text-brand-blue">Organization Owner</Text>
            </View>
            <View className="flex-row justify-between py-2 border-b border-card-border">
              <Text className="font-inter text-xs text-text-secondary">Name</Text>
              <Text className="font-inter font-semibold text-xs text-text-heading">{user?.name}</Text>
            </View>
            <View className="flex-row justify-between py-2">
              <Text className="font-inter text-xs text-text-secondary">Email</Text>
              <Text className="font-inter font-semibold text-xs text-text-heading">{user?.email}</Text>
            </View>
          </View>

          {/* Logout */}
          <Pressable
            onPress={logout}
            className="h-14 rounded-2xl bg-rose-soft border border-rose/20 items-center justify-center flex-row gap-2 active:opacity-75"
          >
            <Ionicons name="log-out-outline" size={20} color="#DC2626" />
            <Text className="font-inter font-bold text-sm text-rose">Sign Out</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
