import { Text, View } from "react-native";

export default function Screen() {
  return (
    <View className="flex-1 bg-parchment items-center justify-center px-6">
      <Text className="font-fraunces text-2xl text-ink text-center">
        Super Admin module
      </Text>

      <Text className="font-inter text-slate text-center mt-2">
        Backend functionality will be connected when the corresponding Super
        Admin API is complete.
      </Text>
    </View>
  );
}
