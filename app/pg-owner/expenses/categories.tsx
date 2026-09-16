import { useState } from "react";
import { Alert, ScrollView, Text, View, StyleSheet, Platform, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { useExpenseCategories, useCreateExpenseCategory, useDeactivateExpenseCategory } from "../../../src/hooks/use-expenses";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";

export default function ExpenseCategoriesScreen() {
  const q = useExpenseCategories();
  const create = useCreateExpenseCategory();
  const del = useDeactivateExpenseCategory();
  const [name, setName] = useState("");

  if (q.isPending) return <LoadingState label="Loading categories…" />;
  if (q.isError) return <ErrorState message="Unable to load categories." />;

  const categories = q.data ?? [];

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone">
        <Stack.Screen options={{ title: "Manage Categories" }} />

        <ScrollView
          className="flex-1 bg-bone"
          contentContainerClassName="p-5 pb-32"
          keyboardShouldPersistTaps="handled"
        >
        <View className="mb-6 mt-4">
          <Text className="font-fraunces text-3xl text-ink-dark font-bold">Categories</Text>
          <Text className="font-inter text-ink-soft text-xs mt-1">
            Manage spending categories for daily PG expense logs.
          </Text>
        </View>

        {/* Form Card */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
          <Text className="font-inter text-ink-dark text-xs font-bold mb-2">
            New Category Name
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Groceries, Repairs, Utilities"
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
                Add Category
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center gap-2 mb-4">
          <Ionicons name="folder-open-outline" size={18} color="#A9782E" />
          <Text className="font-fraunces text-xl text-ink-dark font-bold">Active Categories</Text>
        </View>

        {categories.length === 0 ? (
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
            <Ionicons name="folder-outline" size={44} color="#8A8776" style={{ opacity: 0.5, marginBottom: 12 }} />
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
              No categories
            </Text>
            <Text
              style={{
                fontFamily: "System",
                fontSize: 12,
                color: "#3C4257",
                textAlign: "center",
              }}
            >
              Create your first spending category.
            </Text>
          </View>
        ) : (
          categories.map((c) => (
            <View
              key={c._id}
              className="bg-white rounded-[16px] border border-line p-4 mb-3.5 flex-row justify-between items-center shadow-sm"
            >
              <View className="flex-row items-center gap-3.5">
                <View className="w-9 h-9 rounded-[10px] bg-bone border border-line items-center justify-center">
                  <Ionicons name="folder-outline" size={16} color="#A9782E" />
                </View>
                <View>
                  <Text className="font-inter font-bold text-ink-dark text-sm">{c.name}</Text>
                  {c.isDefault ? (
                    <Text className="font-inter text-[9px] text-ink-soft mt-0.5 font-bold uppercase tracking-wider">
                      System Default
                    </Text>
                  ) : null}
                </View>
              </View>

              {!c.isDefault ? (
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert("Disable category", "Disable this category?", [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Disable",
                        style: "destructive",
                        onPress: () => del.mutate(c._id),
                      },
                    ])
                  }
                  activeOpacity={0.7}
                  className="px-3.5 py-1.5 rounded-[8px] border border-rose/30 bg-rose-soft active:bg-rose-soft/80"
                >
                  <Text className="font-inter font-bold text-[11px] text-rose">Disable</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ))
        )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
