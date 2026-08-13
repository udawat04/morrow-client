import { Text, View } from "react-native";

interface DashboardHeaderProps {
  name?: string;
  subtitle?: string;
}

export function DashboardHeader({ name, subtitle }: DashboardHeaderProps) {
  return (
    <View className="mb-7">
      <Text className="font-inter text-sm text-slate mb-1">Welcome back</Text>

      <Text className="font-fraunces text-3xl text-ink">
        {name || "PG Owner"}
      </Text>

      {subtitle ? (
        <Text className="font-inter text-sm text-slate mt-1">{subtitle}</Text>
      ) : null}
    </View>
  );
}
