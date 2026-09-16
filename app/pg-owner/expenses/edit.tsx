import { zodResolver } from "@hookform/resolvers/zod";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { useEffect, useState, useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { ScrollView, Text, TouchableOpacity, View, ActivityIndicator, StyleSheet, Platform, TextInput, KeyboardAvoidingView } from "react-native";
import { z } from "zod";
import { Ionicons } from "@expo/vector-icons";
import { useExpenseHistory, useUpdateExpense, useExpenseCategories } from "../../../src/hooks/use-expenses";
import { getApiErrorMessage } from "../../../src/utils/api-error";
import { LoadingState, ErrorState } from "../../../src/components/common/ScreenState";

const schema = z.object({
  note: z.string().max(500).optional(),
  items: z.array(
    z.object({
      productName: z.string().min(1, "Product required"),
      categoryId: z.string().optional(),
      categoryName: z.string().optional(),
      price: z.coerce.number().positive("Price must be greater than 0"),
      paymentMethod: z.enum(["CASH", "UPI"]),
    })
  ).min(1),
});

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useExpenseHistory();
  const categories = useExpenseCategories();
  const mutation = useUpdateExpense();
  const [error, setError] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof schema>, any, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      note: "",
      items: [{ productName: "", price: 0, categoryId: undefined, categoryName: undefined, paymentMethod: "CASH" }],
    },
  });

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "items",
  });

  // reactive watch for items field array
  const itemsWatch = useWatch({
    control,
    name: "items",
    defaultValue: [],
  });

  // Live Batch Total calculation
  const batchTotal = useMemo(() => {
    return itemsWatch.reduce((sum, item) => sum + (Number(item?.price) || 0), 0);
  }, [itemsWatch]);

  useEffect(() => {
    const e = (q.data ?? []).find((x) => x._id === id);
    if (e) {
      setValue("note", e.note ?? "");
      replace(
        e.items.map((i) => ({
          productName: i.productName,
          price: i.price,
          categoryId: i.categoryId,
          categoryName: i.categoryName,
          paymentMethod: i.paymentMethod || "CASH",
        }))
      );
    }
  }, [q.data, id, setValue, replace]);

  if (q.isPending) return <LoadingState label="Loading expense details…" />;

  const e = (q.data ?? []).find((x) => x._id === id);
  if (!e) return <ErrorState message="Expense not found." />;

  const locked = new Date(e.expenseDate).toDateString() !== new Date().toDateString() && e.editRequestStatus !== "APPROVED";
  if (locked) {
    return (
      <View className="flex-1 bg-bone p-5 justify-center items-center">
        <Ionicons name="lock-closed-outline" size={48} color="#A8483F" style={{ marginBottom: 12 }} />
        <Text className="font-fraunces text-2xl text-ink-dark font-bold text-center">Expense locked</Text>
        <Text className="font-inter text-ink-soft text-center mt-2 leading-relaxed">
          Previous-day expenses cannot be edited by the PG owner.
        </Text>
      </View>
    );
  }

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      const categoryDataList = categories.data ?? [];
      const defaultCat = categoryDataList.find(c => c.name.toLowerCase() === "other");

      await mutation.mutateAsync({
        id,
        input: {
          items: v.items.map((item) => ({
            ...item,
            categoryId: item.categoryId || defaultCat?._id || undefined,
            categoryName: item.categoryName || defaultCat?.name || "Other",
          })),
          note: v.note || undefined,
        },
      });
      router.back();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update expense."));
    }
  });

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone">
        <Stack.Screen options={{ title: "Edit Expense" }} />

        <ScrollView
          className="flex-1 bg-bone"
          contentContainerClassName="p-5 pb-32"
          keyboardShouldPersistTaps="handled"
        >
        {/* Dynamic Items List Form */}
        <View className="mt-2">
          {fields.map((field, index) => {
            const currentItem = itemsWatch[index] || {};
            const selectedCatId = currentItem.categoryId;

            return (
              <View
                key={field.id}
                className="bg-white rounded-[20px] border border-line p-5 mb-4 shadow-sm"
              >
                {/* Item Card Header */}
                <View className="flex-row justify-between items-center mb-3">
                  <Text style={styles.itemNumText}>
                    ITEM {String(index + 1).padStart(2, "0")}
                  </Text>
                  {fields.length > 1 ? (
                    <TouchableOpacity
                      onPress={() => remove(index)}
                      className="w-[26] h-[26] rounded-[8px] bg-rose-soft items-center justify-center active:opacity-80"
                    >
                      <Ionicons name="close" size={14} color="#A8483F" />
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Name & Price in Same Row */}
                <View className="flex-row gap-3 mb-3.5">
                  <View className="flex-[2]">
                    <Text style={styles.formLabel}>Product name</Text>
                    <Controller
                      control={control}
                      name={`items.${index}.productName`}
                      render={({ field: f }) => (
                        <View>
                          <TextInput
                            placeholder="e.g. Milk, Rice bag"
                            placeholderTextColor="#8A8776"
                            value={f.value}
                            onChangeText={f.onChange}
                            className="w-full bg-bone border border-line rounded-[11px] p-3 text-[13.5px] text-ink-dark font-inter"
                          />
                          {errors.items?.[index]?.productName?.message ? (
                            <Text className="font-inter text-[9px] text-rose mt-1 ml-1 font-bold">
                              {errors.items?.[index]?.productName?.message}
                            </Text>
                          ) : null}
                        </View>
                      )}
                    />
                  </View>

                  <View className="flex-[1]">
                    <Text style={styles.formLabel}>Price (₹)</Text>
                    <Controller
                      control={control}
                      name={`items.${index}.price`}
                      render={({ field: f }) => (
                        <View>
                          <TextInput
                            placeholder="0"
                            placeholderTextColor="#8A8776"
                            keyboardType="numeric"
                            value={f.value ? String(f.value) : ""}
                            onChangeText={f.onChange}
                            style={styles.monoInput}
                            className="w-full bg-bone border border-line rounded-[11px] p-3 text-[13.5px] text-ink-dark"
                          />
                          {errors.items?.[index]?.price?.message ? (
                            <Text className="font-inter text-[9px] text-rose mt-1 ml-1 font-bold">
                              {errors.items?.[index]?.price?.message}
                            </Text>
                          ) : null}
                        </View>
                      )}
                    />
                  </View>
                </View>

                {/* Category Chips Selector */}
                <Text style={styles.formLabel}>Category</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 7 }}
                  className="mb-4"
                >
                  {(categories.data ?? []).map((cat) => {
                    const isSelected = selectedCatId === cat._id;
                    return (
                      <TouchableOpacity
                        delayPressIn={0}
                        key={cat._id}
                        onPress={() => {
                          setValue(`items.${index}.categoryId`, cat._id);
                          setValue(`items.${index}.categoryName`, cat.name);
                        }}
                        activeOpacity={0.7}
                        style={[
                          styles.catChip,
                          isSelected && styles.catChipActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.catChipText,
                            isSelected && styles.catChipTextActive,
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Individual Item Payment Selection */}
                <Text style={styles.formLabel}>Payment Method</Text>
                <Controller
                  control={control}
                  name={`items.${index}.paymentMethod`}
                  render={({ field: f }) => (
                    <View className="flex-row gap-2 mt-1">
                      {["CASH", "UPI"].map((mVal) => {
                        const isSelected = f.value === mVal;
                        return (
                          <TouchableOpacity
                            delayPressIn={0}
                            key={mVal}
                            onPress={() => f.onChange(mVal)}
                            activeOpacity={0.7}
                            style={[
                              styles.itemPayBtn,
                              isSelected && styles.itemPayBtnActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.itemPayBtnText,
                                isSelected && styles.itemPayBtnTextActive,
                              ]}
                            >
                              {mVal === "CASH" ? "Cash" : "UPI / Online"}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                />
              </View>
            );
          })}
        </View>

        {/* Add Another Item Button */}
        <TouchableOpacity
          onPress={() => append({ productName: "", price: 0, categoryId: undefined, categoryName: undefined, paymentMethod: "CASH" })}
          style={styles.addButton}
          activeOpacity={0.7}
          className="mb-6"
        >
          <Text style={styles.addButtonText}>+ Add another item</Text>
        </TouchableOpacity>

        {/* Notes input */}
        <Text style={styles.formLabel}>Note (optional)</Text>
        <Controller
          control={control}
          name="note"
          render={({ field: f }) => (
            <TextInput
              placeholder="e.g. Daily grocery and maintenance bills"
              placeholderTextColor="#8A8776"
              multiline
              numberOfLines={3}
              value={f.value}
              onChangeText={f.onChange}
              textAlignVertical="top"
              className="w-full bg-bone border border-line rounded-[11px] p-3 text-[13px] text-ink-dark min-h-[70px] font-inter"
            />
          )}
        />

        {error ? (
          <Text className="font-inter text-rose text-xs font-bold mt-4 ml-1">
            {error}
          </Text>
        ) : null}

        </ScrollView>

        {/* Sticky Save Action Bar at the Bottom */}
        <View style={styles.saveBar}>
          <View>
            <Text style={styles.saveBarLabel}>Batch total</Text>
            <Text style={styles.saveBarVal}>
              ₹{batchTotal.toLocaleString("en-IN")}
            </Text>
          </View>

          <TouchableOpacity
            onPress={submit}
            disabled={isSubmitting || mutation.isPending}
            activeOpacity={0.8}
            className="bg-ink-dark h-12 px-6 rounded-[12px] flex-row items-center justify-center min-w-[130px] active:opacity-90"
          >
            {isSubmitting || mutation.isPending ? (
              <ActivityIndicator size="small" color="#FFF" />
            ) : (
              <Text className="font-inter font-bold text-white text-xs">
                Save changes
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  itemNumText: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontSize: 11,
    fontWeight: "700",
    color: "#A9782E",
    letterSpacing: 0.5,
  },
  formLabel: {
    fontFamily: "System",
    fontSize: 12,
    fontWeight: "600",
    color: "#14182A",
    marginBottom: 6,
    marginTop: 6,
  },
  monoInput: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "600",
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#E6E3DC",
    backgroundColor: "#FFFFFF",
  },
  catChipActive: {
    backgroundColor: "#F1E4CB",
    borderColor: "#A9782E",
  },
  catChipText: {
    fontFamily: "System",
    fontSize: 11.5,
    fontWeight: "600",
    color: "#3C4257",
  },
  catChipTextActive: {
    color: "#A9782E",
  },
  addButton: {
    width: "100%",
    borderStyle: "dashed",
    borderWidth: 1.5,
    borderColor: "#C8C4B6",
    borderRadius: 13,
    padding: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  addButtonText: {
    fontFamily: "System",
    fontSize: 13,
    fontWeight: "700",
    color: "#A9782E",
  },
  saveBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderTopWidth: 1,
    borderTopColor: "#E6E3DC",
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: Platform.OS === "ios" ? 28 : 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  saveBarLabel: {
    fontSize: 10,
    color: "#8A8776",
    fontWeight: "700",
    textTransform: "uppercase",
  },
  saveBarVal: {
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
    fontWeight: "700",
    fontSize: 20,
    color: "#14182A",
    marginTop: 2,
  },
  itemPayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E6E3DC",
    backgroundColor: "#FFFFFF",
  },
  itemPayBtnActive: {
    backgroundColor: "#14182A",
    borderColor: "#14182A",
  },
  itemPayBtnText: {
    fontFamily: "System",
    fontSize: 10,
    fontWeight: "700",
    color: "#3C4257",
  },
  itemPayBtnTextActive: {
    color: "#FFFFFF",
  },
});
