import { Pressable, Text, View } from "react-native";

interface QuickActionProps {
  title: string;
  description: string;
  onPress: () => void;
}

export function QuickAction({ title, description, onPress }: QuickActionProps) {
  return (
    <Pressable
      onPress={onPress}
      className="rounded-2xl bg-ink p-4 mb-3 active:opacity-80"
    >
      <Text className="font-inter font-semibold text-parchment text-base">
        {title}
      </Text>

      <Text className="font-inter text-parchment/70 text-sm mt-1">
        {description}
      </Text>
    </Pressable>
  );
}
