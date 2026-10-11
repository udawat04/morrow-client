import { useState, useMemo } from "react";
import {
  ScrollView,
  Text,
  View,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useExpenseProducts,
  useQuickAddExpenseProduct,
  useDeleteExpenseProduct,
} from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";
import { useToast } from "../../../src/components/ui/Toast";
import { getApiErrorMessage } from "../../../src/utils/api-error";

export default function ExpenseProductsScreen() {
  const q = useExpenseProducts();
  const create = useQuickAddExpenseProduct();
  const deleteProduct = useDeleteExpenseProduct();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [search, setSearch] = useState("");

  const products = q.data ?? [];

  const filteredProducts = useMemo(() => {
    if (!search.trim()) return products;
    const term = search.trim().toLowerCase();
    return products.filter((p) => p.name.toLowerCase().includes(term));
  }, [products, search]);

  const handleAddProduct = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.show("Please enter a product name", "error");
      return;
    }
    try {
      await create.mutateAsync(trimmed);
      setName("");
      toast.show(`Added "${trimmed}" to products`, "success");
    } catch (err) {
      toast.show(getApiErrorMessage(err, "Failed to add product"), "error");
    }
  };

  const handleDeleteProduct = (p: { _id: string; name: string }) => {
    Alert.alert(
      "Remove Product",
      `Are you sure you want to remove "${p.name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteProduct.mutateAsync(p._id);
              toast.show(`Removed "${p.name}"`, "success");
            } catch (err) {
              toast.show(getApiErrorMessage(err, "Failed to remove product"), "error");
            }
          },
        },
      ]
    );
  };

  if (q.isPending) return <LoadingState label="Loading products…" />;
  if (q.isError) return <ErrorState message="Unable to load products." onRetry={() => void q.refetch()} />;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone" style={{ paddingTop: insets.top }}>
        <Stack.Screen options={{ headerShown: false }} />

        {/* Top Header Bar */}
        <View className="px-5 pt-3 pb-4 bg-white border-b border-line shadow-sm flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 flex-1 mr-3">
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.7}
              className="w-10 h-10 rounded-xl bg-bone border border-line items-center justify-center active:bg-line/40"
            >
              <Ionicons name="arrow-back" size={20} color="#14182A" />
            </TouchableOpacity>

            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text
                  numberOfLines={1}
                  className="font-fraunces text-2xl text-ink-dark font-bold"
                >
                  Manage Products
                </Text>
                <View className="bg-brass-soft border border-brass/20 px-2 py-0.5 rounded-full">
                  <Text className="font-inter font-bold text-[10px] text-brass">
                    {products.length}
                  </Text>
                </View>
              </View>
              <Text numberOfLines={1} className="font-inter text-ink-soft text-xs mt-0.5">
                Quick-pick catalog for fast expense logging
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          className="flex-1 bg-bone"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 60,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Add Product Form Card */}
          <View className="bg-white rounded-[22px] border border-line p-5 mb-5 shadow-sm">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-7 h-7 rounded-lg bg-brass-soft border border-brass/20 items-center justify-center">
                <Ionicons name="add" size={16} color="#A9782E" />
              </View>
              <Text className="font-inter text-ink-dark text-sm font-bold">
                Add New Product
              </Text>
            </View>

            <View className="relative mb-3.5">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Rice bag, Milk, Handwash, LED Bulb"
                placeholderTextColor="#8A8776"
                returnKeyType="done"
                onSubmitEditing={handleAddProduct}
                className="w-full bg-bone border border-line rounded-[14px] px-4 py-3 text-sm text-ink-dark font-inter pr-10"
              />
              {name.length > 0 && (
                <TouchableOpacity
                  onPress={() => setName("")}
                  className="absolute right-3 top-3.5"
                  activeOpacity={0.7}
                >
                  <Ionicons name="close-circle" size={18} color="#8A8776" />
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              onPress={handleAddProduct}
              disabled={create.isPending || !name.trim()}
              activeOpacity={0.8}
              className={`h-11 rounded-[14px] flex-row items-center justify-center gap-2 shadow-sm ${
                create.isPending || !name.trim()
                  ? "bg-brass/50 opacity-60"
                  : "bg-brass active:opacity-90"
              }`}
            >
              {create.isPending ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Ionicons name="add-circle-outline" size={16} color="#FFF" />
                  <Text className="font-inter font-bold text-white text-xs tracking-wide">
                    Add to Catalog
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Search bar when products exist */}
          {products.length > 3 && (
            <View className="bg-white rounded-[14px] border border-line px-3.5 py-2 mb-4 flex-row items-center gap-2 shadow-sm">
              <Ionicons name="search-outline" size={16} color="#8A8776" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search products..."
                placeholderTextColor="#8A8776"
                className="flex-1 font-inter text-xs text-ink-dark py-1"
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch("")} activeOpacity={0.7}>
                  <Ionicons name="close-circle" size={16} color="#8A8776" />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Section Header */}
          <View className="flex-row items-center justify-between mb-3 px-1">
            <View className="flex-row items-center gap-2">
              <Ionicons name="pricetags-outline" size={16} color="#A9782E" />
              <Text className="font-inter text-xs font-bold text-ink-soft uppercase tracking-wider">
                Product Catalog ({filteredProducts.length})
              </Text>
            </View>
          </View>

          {/* Products List or Empty State */}
          {products.length === 0 ? (
            <View className="p-8 items-center justify-center bg-white border border-line rounded-[22px] shadow-sm">
              <View className="w-14 h-14 rounded-full bg-brass-soft items-center justify-center mb-3">
                <Ionicons name="pricetags-outline" size={28} color="#A9782E" />
              </View>
              <Text className="font-fraunces font-bold text-base text-ink-dark text-center mb-1">
                No products logged yet
              </Text>
              <Text className="font-inter text-xs text-ink-soft text-center leading-relaxed max-w-[260px]">
                Add frequent items like groceries, cleaning supplies, and utilities for 1-tap logging.
              </Text>
            </View>
          ) : filteredProducts.length === 0 ? (
            <View className="p-8 items-center justify-center bg-white border border-line rounded-[22px] shadow-sm">
              <Ionicons name="search-outline" size={32} color="#8A8776" style={{ opacity: 0.5, marginBottom: 8 }} />
              <Text className="font-inter font-bold text-sm text-ink-dark text-center">
                No matching products
              </Text>
              <Text className="font-inter text-xs text-ink-soft text-center mt-1">
                Try searching with a different term
              </Text>
            </View>
          ) : (
            <View className="bg-white rounded-[22px] border border-line shadow-sm overflow-hidden">
              {filteredProducts.map((p, idx) => (
                <View
                  key={p._id}
                  style={{
                    borderBottomWidth: idx === filteredProducts.length - 1 ? 0 : 1,
                    borderBottomColor: "#E6E3DC50",
                  }}
                  className="px-4 py-3.5 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-3 flex-1 mr-2">
                    <View className="w-9 h-9 rounded-[11px] bg-bone border border-line items-center justify-center">
                      <Ionicons name="pricetag-outline" size={15} color="#A9782E" />
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-inter font-bold text-ink-dark text-[13px]"
                      >
                        {p.name}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleDeleteProduct(p)}
                    activeOpacity={0.7}
                    className="w-8 h-8 rounded-lg bg-rose-soft/70 border border-rose/20 items-center justify-center active:bg-rose-soft"
                  >
                    <Ionicons name="trash-outline" size={14} color="#DC2626" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
