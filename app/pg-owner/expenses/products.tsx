import { useState } from "react";
import { ScrollView, Text, View, StyleSheet, Platform, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { useExpenseProducts, useQuickAddExpenseProduct } from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";

export default function ExpenseProductsScreen() {
  const q = useExpenseProducts();
  const create = useQuickAddExpenseProduct();
  const [name, setName] = useState("");

  if (q.isPending) return <LoadingState label="Loading products…" />;
  if (q.isError) return <ErrorState message="Unable to load products." />;

  const products = q.data ?? [];

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone">
        <Stack.Screen options={{ title: "Manage Products" }} />

        <ScrollView
          className="flex-1 bg-bone"
          contentContainerClassName="p-5 pb-32"
          keyboardShouldPersistTaps="handled"
        >
        <View className="mb-6 mt-4">
          <Text className="font-fraunces text-3xl text-ink-dark font-bold">Products</Text>
          <Text className="font-inter text-ink-soft text-xs mt-1 leading-relaxed">
            Frequently logged items for fast selection during expense logging.
          </Text>
        </View>

        {/* Form Card */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
          <Text className="font-inter text-ink-dark text-xs font-bold mb-2">
            New Product Name
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Rice bag, Soap, LED Bulb"
            placeholderTextColor="#8A8776"
            className="w-full bg-bone border border-line rounded-[11px] p-3 text-[13px] text-ink-dark mb-4 font-inter"
          />

          <TouchableOpacity
            onPress={async () => {
              if (name.trim()) {
                await create.mutateAsync(name.trim());
                setName("");
              }
            }}
            disabled={create.isPending}
            activeOpacity={0.8}
            className="bg-brass h-11 rounded-[12px] flex-row items-center justify-center shadow-sm active:opacity-90"
          >
            {create.isPending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text className="font-inter font-bold text-white text-xs">
                Add Product
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center gap-2 mb-4">
          <Ionicons name="pricetags-outline" size={18} color="#A9782E" />
          <Text className="font-fraunces text-xl text-ink-dark font-bold">Logged Products</Text>
        </View>

        {products.length === 0 ? (
          /* Inline Empty state card using safe styles */
          <View
            style={{
              paddingVertical: 48,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#FFFFFF",
              borderWidth: 1,
              borderColor: "#E6E3DC",
              borderRadius: 20,
              shadowColor: "#14182A",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.04,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <Ionicons name="pricetags-outline" size={44} color="#8A8776" style={{ opacity: 0.5, marginBottom: 12 }} />
            <Text
              style={{
                fontFamily: "System",
                fontSize: 15,
                fontWeight: "700",
                color: "#14182A",
                textAlign: "center",
                marginBottom: 6,
              }}
            >
              No products
            </Text>
            <Text
              style={{
                fontFamily: "System",
                fontSize: 12,
                color: "#3C4257",
                textAlign: "center",
              }}
            >
              Create products for faster expense entry.
            </Text>
          </View>
        ) : (
          <View className="bg-white rounded-[20px] border border-line p-2 shadow-sm">
            {products.map((p, idx) => (
              <View
                key={p._id}
                style={{
                  borderBottomWidth: idx === products.length - 1 ? 0 : 1,
                  borderBottomColor: "#E6E3DC45",
                }}
                className="p-4 flex-row items-center gap-3.5"
              >
                <View className="w-[34px] h-[34px] rounded-[10px] bg-bone border border-line items-center justify-center">
                  <Ionicons name="pricetag-outline" size={14} color="#A9782E" />
                </View>
                <Text className="font-inter font-bold text-ink-dark text-sm flex-1">
                  {p.name}
                </Text>
              </View>
            ))}
          </View>
        )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
