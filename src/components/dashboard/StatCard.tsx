import { Text, View } from "react-native";

interface StatCardProps {
  label: string;
  value: string;
  description?: string;
  valueClassName?: string;
}

export function StatCard({
  label,
  value,
  description,
  valueClassName = "text-ink",
}: StatCardProps) {
  return (
    <View className="flex-1 rounded-2xl bg-white border border-slate/10 p-4">
      <Text className="font-inter text-sm text-slate">{label}</Text>

      <Text className={`font-plex text-2xl mt-2 ${valueClassName}`}>
        {value}
      </Text>

      {description ? (
        <Text className="font-inter text-xs text-slate mt-2">
          {description}
        </Text>
      ) : null}
    </View>
  );
}
