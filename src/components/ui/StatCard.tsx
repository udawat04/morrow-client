import { Text, View } from "react-native";

import { AppCard } from "./AppCard";

interface StatCardProps {
  label: string;
  value: string;
  caption?: string;
  tone?: "default" | "gold" | "green" | "rust";
}

export function StatCard({
  label,
  value,
  caption,
  tone = "default",
}: StatCardProps) {
  const valueClass =
    tone === "gold"
      ? "text-gold"
      : tone === "green"
        ? "text-ledger"
        : tone === "rust"
          ? "text-rust"
          : "text-ink";

  return (
    <AppCard className="flex-1 min-w-[150px]">
      <Text className="font-inter text-sm text-slate">{label}</Text>

      <Text className={`font-plex text-2xl mt-2 ${valueClass}`}>{value}</Text>

      {caption ? (
        <Text className="font-inter text-xs text-slate mt-2">{caption}</Text>
      ) : null}
    </AppCard>
  );
}
