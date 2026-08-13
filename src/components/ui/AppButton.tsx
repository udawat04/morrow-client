import { ActivityIndicator, Pressable, Text } from "react-native";

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "gold" | "outline" | "danger";
  loading?: boolean;
  disabled?: boolean;
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
}: AppButtonProps) {
  const containerClass =
    variant === "primary"
      ? "bg-ink"
      : variant === "gold"
        ? "bg-gold"
        : variant === "danger"
          ? "bg-rust"
          : "bg-transparent border border-ink";

  const textClass = variant === "outline" ? "text-ink" : "text-parchment";

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      className={`h-12 rounded-2xl items-center justify-center px-5 ${containerClass} ${
        disabled || loading ? "opacity-50" : ""
      }`}
    >
      {loading ? (
        <ActivityIndicator color="#FAF7F1" />
      ) : (
        <Text className={`font-inter font-semibold ${textClass}`}>{title}</Text>
      )}
    </Pressable>
  );
}
