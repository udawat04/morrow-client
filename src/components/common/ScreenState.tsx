import { ActivityIndicator, Pressable, Text, View } from "react-native";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <View className="flex-1 items-center justify-center bg-parchment px-6"><ActivityIndicator color="#1B2A4C" /><Text className="font-inter text-slate mt-3">{label}</Text></View>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <View className="flex-1 items-center justify-center bg-parchment px-6"><Text className="font-fraunces text-2xl text-ink text-center">Something went wrong</Text><Text className="font-inter text-slate text-center mt-2">{message}</Text>{onRetry ? <Pressable onPress={onRetry} className="mt-5 rounded-xl bg-ink px-5 py-3"><Text className="font-inter font-semibold text-parchment">Retry</Text></Pressable> : null}</View>;
}

export function EmptyState({ title, message, actionText, onAction }: { title: string; message: string; actionText?: string; onAction?: () => void }) {
  return <View className="items-center justify-center py-16 px-6"><Text className="font-fraunces text-2xl text-ink text-center">{title}</Text><Text className="font-inter text-slate text-center mt-2">{message}</Text>{actionText && onAction ? <Pressable onPress={onAction} className="mt-5 rounded-xl bg-ink px-5 py-3"><Text className="font-inter font-semibold text-parchment">{actionText}</Text></Pressable> : null}</View>;
}
