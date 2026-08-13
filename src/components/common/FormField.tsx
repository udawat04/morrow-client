import { Text, TextInput, TextInputProps, View } from "react-native";

export function FormField({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View className="mb-4">
      {label ? (
        <Text className="font-inter font-bold text-ink-dark text-[11px] uppercase tracking-wider mb-2 ml-0.5">
          {label}
        </Text>
      ) : null}
      <TextInput
        {...props}
        placeholderTextColor="#8A8776"
        className={`rounded-[12px] border ${
          error ? "border-rose" : "border-line"
        } bg-bone px-4 font-inter text-ink-dark text-sm ${
          props.multiline ? "min-h-[100px] py-4" : "h-12"
        }`}
        textAlignVertical={props.multiline ? "top" : "center"}
      />
      {error ? (
        <Text className="font-inter text-xs text-rose font-semibold mt-1 ml-0.5">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Text
      onPress={onPress}
      className={`rounded-[12px] border px-4 py-2.5 font-inter font-semibold text-xs ${
        selected
          ? "bg-ink-dark text-white border-ink-dark"
          : "bg-white text-ink-soft border-line"
      }`}
    >
      {label}
    </Text>
  );
}
