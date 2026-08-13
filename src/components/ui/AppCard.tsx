import { PropsWithChildren } from "react";
import { View } from "react-native";

interface AppCardProps extends PropsWithChildren {
  className?: string;
}

export function AppCard({ children, className = "" }: AppCardProps) {
  return (
    <View
      className={`rounded-3xl bg-white border border-slate/10 p-5 ${className}`}
    >
      {children}
    </View>
  );
}
