import { Text, View } from "react-native";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
}

export function SectionHeader({ title, subtitle }: SectionHeaderProps) {
  return (
    <View className="mb-4">
      <Text className="font-fraunces text-2xl text-ink">{title}</Text>

      {subtitle ? (
        <Text className="font-inter text-sm text-slate mt-1">{subtitle}</Text>
      ) : null}
    </View>
  );
}
