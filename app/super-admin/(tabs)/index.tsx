import { Pressable, ScrollView, Text, View } from "react-native";

import { router } from "expo-router";

import { useAuth } from "../../../src/auth/auth-context";

import { DashboardHeader } from "../../../src/components/dashboard/DashboardHeader";
import { QuickAction } from "../../../src/components/dashboard/QuickAction";
import { SectionHeader } from "../../../src/components/dashboard/SectionHeader";
import { StatCard } from "../../../src/components/dashboard/StatCard";

export default function SuperAdminDashboard() {
  const { user, logout } = useAuth();

  return (
    <View className="flex-1 bg-parchment">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-14 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader
          name={user?.name || "Super Admin"}
          subtitle="Platform administration."
        />

        {/* Platform summary */}

        <View className="flex-row gap-3 mb-8">
          <StatCard label="PGs" value="—" description="Registered tenants" />

          <StatCard label="Users" value="—" description="Platform users" />
        </View>

        {/* Admin tools */}

        <View className="mb-8">
          <SectionHeader title="Administration" />

          <QuickAction
            title="Manage PGs"
            description="View and manage platform tenants."
            onPress={() => router.push("/super-admin/tenants")}
          />

          <QuickAction
            title="Manage users"
            description="Review platform users."
            onPress={() => router.push("/super-admin/users")}
          />

          <QuickAction
            title="Corrections"
            description="Privileged previous-day corrections."
            onPress={() => router.push("/super-admin/corrections")}
          />

          <QuickAction
            title="Audit logs"
            description="Review administrative activity."
            onPress={() => router.push("/super-admin/audit-logs/index")}
          />
        </View>

        {/* Backend status */}

        <View className="rounded-2xl bg-gold/10 border border-gold/20 p-4 mb-8">
          <Text className="font-inter font-semibold text-ink">
            Super Admin backend
          </Text>

          <Text className="font-inter text-sm text-slate mt-1">
            Super Admin APIs and audit functionality are being implemented
            separately.
          </Text>
        </View>

        {/* Account */}

        <View className="border-t border-slate/10 pt-5">
          <Text className="font-inter text-sm text-slate">Signed in as</Text>

          <Text className="font-inter font-semibold text-ink mt-1">
            {user?.email || "Super Admin"}
          </Text>

          <Pressable
            onPress={logout}
            className="mt-5 h-12 rounded-xl border border-rust/30 items-center justify-center"
          >
            <Text className="font-inter font-semibold text-rust">Logout</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
