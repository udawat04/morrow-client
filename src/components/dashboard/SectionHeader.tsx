import { Text, View } from "react-native";

interface SectionHeaderProps {
  title: string;
  actionText?: string;
}

export function SectionHeader({ title, actionText }: SectionHeaderProps) {
  return (
    <View className="flex-row items-center justify-between mb-3">
      <Text className="font-fraunces text-xl text-ink">{title}</Text>

      {actionText ? (
        <Text className="font-inter font-semibold text-gold text-sm">
          {actionText}
        </Text>
      ) : null}
    </View>
  );
}
