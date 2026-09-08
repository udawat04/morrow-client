import { ActivityIndicator, Pressable, Text } from "react-native";

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "blue" | "orange" | "gold" | "outline" | "danger";
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  className?: string;
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  icon,
  className = "",
}: AppButtonProps) {
  const containerClass =
    variant === "primary"
      ? "bg-brand-navy active:bg-brand-navy-hover"
      : variant === "blue" || variant === "gold"
        ? "bg-brand-blue active:bg-brand-blue-hover"
        : variant === "orange"
          ? "bg-primary-orange active:bg-primary-orange-hover"
          : variant === "danger"
            ? "bg-rust"
            : "bg-white border border-card-border";

  const textClass = variant === "outline" ? "text-text-heading" : "text-white";

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      className={`h-12 rounded-2xl flex-row items-center justify-center px-5 gap-2 shadow-xs ${containerClass} ${
        disabled || loading ? "opacity-50" : ""
      } ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "outline" ? "#0F172A" : "#FFFFFF"} />
      ) : (
        <>
          {icon}
          <Text className={`font-inter font-semibold text-sm ${textClass}`}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}
