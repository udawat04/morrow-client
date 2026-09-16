import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ScrollView, Text, TouchableOpacity, View, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { useEffect, useState } from "react";
import { FormField, Choice } from "../../../../src/components/common/FormField";
import { roomSchema } from "../../../../src/schemas/room.schemas";
import { useRoom, useUpdateRoom } from "../../../../src/hooks/use-rooms";
import { getApiErrorMessage } from "../../../../src/utils/api-error";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";

const types = ["SINGLE", "DOUBLE", "TRIPLE", "FOUR_BED", "CUSTOM"] as const;

export default function EditRoomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useRoom(id);
  const mutation = useUpdateRoom();
  const [error, setError] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof roomSchema>, any, z.output<typeof roomSchema>>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      roomNumber: "",
      roomName: "",
      floor: "",
      roomType: "DOUBLE",
      capacity: 2,
      defaultRent: 0,
      description: "",
    },
  });

  const selectedType = useWatch({ control, name: "roomType" });

  // Load existing room details
  useEffect(() => {
    if (q.data) {
      const room = q.data;
      setValue("roomNumber", room.roomNumber);
      setValue("roomName", room.roomName ?? "");
      setValue("floor", room.floor ?? "");
      setValue("roomType", room.roomType);
      setValue("capacity", room.capacity);
      setValue("defaultRent", room.defaultRent ?? 0);
      setValue("description", room.description ?? "");
    }
  }, [q.data, setValue]);

  // Sync capacity with roomType selection
  useEffect(() => {
    if (selectedType === "SINGLE") {
      setValue("capacity", 1, { shouldValidate: true });
    } else if (selectedType === "DOUBLE") {
      setValue("capacity", 2, { shouldValidate: true });
    } else if (selectedType === "TRIPLE") {
      setValue("capacity", 3, { shouldValidate: true });
    } else if (selectedType === "FOUR_BED") {
      setValue("capacity", 4, { shouldValidate: true });
    }
  }, [selectedType, setValue]);

  if (q.isPending) return <LoadingState label="Loading room details…" />;
  if (q.isError || !q.data) return <ErrorState message="Room not found." />;
  const room = q.data;

  const submit = handleSubmit(async (values) => {
    setError("");
    try {
      await mutation.mutateAsync({ id, input: values });
      router.back();
    } catch (e) {
      setError(getApiErrorMessage(e, "Failed to update room."));
    }
  });

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone">
        <ScrollView contentContainerClassName="p-5 pb-24" keyboardShouldPersistTaps="handled">
        <Stack.Screen options={{ title: "Edit Room" }} />
        {/* Page Header */}
        <View className="mb-6 mt-4">
          <Text className="font-fraunces font-bold text-3xl text-ink-dark">
            Edit Room {room.roomNumber}
          </Text>
          <Text className="font-inter text-xs text-ink-soft mt-1">
            Update room capacity and default rent settings
          </Text>
        </View>

        <View className="bg-white rounded-[20px] border border-line p-5 mb-6 shadow-sm">
          <Controller
            control={control}
            name="roomNumber"
            render={({ field }) => (
              <FormField
                label="Room Number *"
                placeholder="e.g. 101"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.roomNumber?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="roomName"
            render={({ field }) => (
              <FormField
                label="Room Name (Optional)"
                placeholder="e.g. Rose Room"
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Controller
            control={control}
            name="floor"
            render={({ field }) => (
              <FormField
                label="Floor / Level"
                placeholder="e.g. First Floor"
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />

          <Text className="font-inter font-bold text-ink-dark text-[11px] uppercase tracking-wider mb-2.5 ml-0.5">
            Room Type
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-5">
            {types.map((type) => (
              <Choice
                key={type}
                label={type === "FOUR_BED" ? "FOUR BED" : type}
                selected={selectedType === type}
                onPress={() => setValue("roomType", type, { shouldValidate: true })}
              />
            ))}
          </View>

          <Controller
            control={control}
            name="capacity"
            render={({ field }) => (
              <FormField
                label="Capacity (Beds) *"
                placeholder="e.g. 2"
                keyboardType="number-pad"
                value={String(field.value ?? "")}
                onChangeText={field.onChange}
                editable={selectedType === "CUSTOM"}
                error={errors.capacity?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="defaultRent"
            render={({ field }) => (
              <FormField
                label="Default Rent (₹)"
                placeholder="e.g. 6500"
                keyboardType="numeric"
                value={String(field.value ?? "")}
                onChangeText={field.onChange}
                error={errors.defaultRent?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              <FormField
                label="Description (Optional)"
                placeholder="e.g. Attached washroom, balcony view"
                multiline
                value={field.value}
                onChangeText={field.onChange}
              />
            )}
          />
        </View>

        {error ? <Text className="font-inter text-rose font-semibold mb-4 ml-0.5">{error}</Text> : null}
        
        <View className="flex-row gap-4">
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => router.back()}
            activeOpacity={0.7}
            className="flex-1 h-14 rounded-xl items-center justify-center border border-line bg-transparent"
          >
            <Text className="font-inter font-bold text-ink-soft">Cancel</Text>
          </TouchableOpacity>
          <View className="flex-1">
            <TouchableOpacity
              onPress={submit}
              disabled={isSubmitting || mutation.isPending}
              activeOpacity={0.8}
              className="w-full h-14 bg-brass rounded-xl items-center justify-center flex-row gap-2 active:opacity-90 shadow-sm"
            >
              {(isSubmitting || mutation.isPending) && <ActivityIndicator size="small" color="#fff" />}
              <Text className="text-white font-inter font-bold text-sm">Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}
