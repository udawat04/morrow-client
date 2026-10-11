import { useState, useMemo } from "react";
import {
  Alert,
  ScrollView,
  Text,
  View,
  Platform,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  useExpenseCategories,
  useCreateExpenseCategory,
  useDeactivateExpenseCategory,
} from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";
import { useToast } from "../../../src/components/ui/Toast";
import { getApiErrorMessage } from "../../../src/utils/api-error";

export default function ExpenseCategoriesScreen() {
  const q = useExpenseCategories();
  const create = useCreateExpenseCategory();
  const del = useDeactivateExpenseCategory();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState("");
  const [search, setSearch] = useState("");

  const categories = q.data ?? [];

  const filteredCategories = useMemo(() => {
    if (!search.trim()) return categories;
    const term = search.trim().toLowerCase();
    return categories.filter((c) => c.name.toLowerCase().includes(term));
  }, [categories, search]);

  const handleAddCategory = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.show("Please enter a category name", "error");
      return;
    }
    try {
      await create.mutateAsync(trimmed);
      setName("");
      toast.show(`Added "${trimmed}" to categories`, "success");
    } catch (err) {
      toast.show(getApiErrorMessage(err, "Failed to add category"), "error");
    }
  };

  const handleDisableCategory = (c: { _id: string; name: string }) => {
    Alert.alert(
      "Disable Category",
      `Are you sure you want to disable "${c.name}"? Past expense records will retain this category.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disable",
          style: "destructive",
          onPress: async () => {
            try {
              await del.mutateAsync(c._id);
              toast.show(`Disabled "${c.name}"`, "success");
            } catch (err) {
              toast.show(getApiErrorMessage(err, "Failed to disable category"), "error");
            }
          },
        },
      ]
    );
  };

  if (q.isPending) return <LoadingState label="Loading categories…" />;
  if (q.isError) return <ErrorState message="Unable to load categories." onRetry={() => void q.refetch()} />;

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
                  Manage Categories
                </Text>
                <View className="bg-brass-soft border border-brass/20 px-2 py-0.5 rounded-full">
                  <Text className="font-inter font-bold text-[10px] text-brass">
                    {categories.length}
                  </Text>
                </View>
              </View>
              <Text numberOfLines={1} className="font-inter text-ink-soft text-xs mt-0.5">
                Organize and categorize your PG expenses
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
          {/* Add Category Form Card */}
          <View className="bg-white rounded-[22px] border border-line p-5 mb-5 shadow-sm">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-7 h-7 rounded-lg bg-brass-soft border border-brass/20 items-center justify-center">
                <Ionicons name="add" size={16} color="#A9782E" />
              </View>
              <Text className="font-inter text-ink-dark text-sm font-bold">
                Add New Category
              </Text>
            </View>

            <View className="relative mb-3.5">
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Groceries, Plumbing, Internet, Staff"
                placeholderTextColor="#8A8776"
                returnKeyType="done"
                onSubmitEditing={handleAddCategory}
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
              onPress={handleAddCategory}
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
                  <Ionicons name="folder-outline" size={16} color="#FFF" />
                  <Text className="font-inter font-bold text-white text-xs tracking-wide">
                    Create Category
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Search bar when categories exist */}
          {categories.length > 3 && (
            <View className="bg-white rounded-[14px] border border-line px-3.5 py-2 mb-4 flex-row items-center gap-2 shadow-sm">
              <Ionicons name="search-outline" size={16} color="#8A8776" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search categories..."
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
              <Ionicons name="folder-open-outline" size={16} color="#A9782E" />
              <Text className="font-inter text-xs font-bold text-ink-soft uppercase tracking-wider">
                Active Categories ({filteredCategories.length})
              </Text>
            </View>
          </View>

          {/* Categories List or Empty State */}
          {categories.length === 0 ? (
            <View className="p-8 items-center justify-center bg-white border border-line rounded-[22px] shadow-sm">
              <View className="w-14 h-14 rounded-full bg-brass-soft items-center justify-center mb-3">
                <Ionicons name="folder-outline" size={28} color="#A9782E" />
              </View>
              <Text className="font-fraunces font-bold text-base text-ink-dark text-center mb-1">
                No categories available
              </Text>
              <Text className="font-inter text-xs text-ink-soft text-center leading-relaxed max-w-[260px]">
                Create categories to track your spending habits across groceries, repairs, and utilities.
              </Text>
            </View>
          ) : filteredCategories.length === 0 ? (
            <View className="p-8 items-center justify-center bg-white border border-line rounded-[22px] shadow-sm">
              <Ionicons name="search-outline" size={32} color="#8A8776" style={{ opacity: 0.5, marginBottom: 8 }} />
              <Text className="font-inter font-bold text-sm text-ink-dark text-center">
                No matching categories
              </Text>
              <Text className="font-inter text-xs text-ink-soft text-center mt-1">
                Try searching with a different term
              </Text>
            </View>
          ) : (
            <View className="bg-white rounded-[22px] border border-line shadow-sm overflow-hidden">
              {filteredCategories.map((c, idx) => (
                <View
                  key={c._id}
                  style={{
                    borderBottomWidth: idx === filteredCategories.length - 1 ? 0 : 1,
                    borderBottomColor: "#E6E3DC50",
                  }}
                  className="px-4 py-3.5 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-3 flex-1 mr-2">
                    <View className="w-9 h-9 rounded-[11px] bg-bone border border-line items-center justify-center">
                      <Ionicons name="folder-outline" size={15} color="#A9782E" />
                    </View>
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-inter font-bold text-ink-dark text-[13px]"
                      >
                        {c.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="font-inter text-[10px] text-ink-soft mt-0.5 uppercase tracking-wider font-semibold"
                      >
                        {c.isDefault ? "System Default" : "Custom Category"}
                      </Text>
                    </View>
                  </View>

                  {!c.isDefault ? (
                    <TouchableOpacity
                      onPress={() => handleDisableCategory(c)}
                      activeOpacity={0.7}
                      className="px-2.5 py-1 rounded-lg border border-rose/30 bg-rose-soft active:bg-rose-soft/80 flex-row items-center gap-1"
                    >
                      <Ionicons name="close-circle-outline" size={12} color="#DC2626" />
                      <Text className="font-inter font-bold text-[10px] text-rose">
                        Disable
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View className="px-2 py-0.5 rounded-full bg-bone border border-line">
                      <Text className="font-inter text-[9px] font-bold text-[#8A8776] uppercase">
                        Default
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
