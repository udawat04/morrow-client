import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { router } from "expo-router";
import {
  getOrganizationPgs,
  createOrganizationPg,
  softDeletePg,
  deactivatePg,
  activatePg,
  type OrganizationPgItem,
} from "../../../src/api/organization.api";
import { useAuth } from "../../../src/auth/auth-context";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../../../src/components/ui/Toast";
import type { LocalImage } from "../../../src/types/auth.types";

export default function OrganizationPgsScreen() {
  const { switchPg } = useAuth();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const [pgs, setPgs] = useState<OrganizationPgItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add PG Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [photo, setPhoto] = useState<LocalImage | undefined>();
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [isLocating, setIsLocating] = useState(false);
  const [gateOpeningTime, setGateOpeningTime] = useState("");
  const [gateClosingTime, setGateClosingTime] = useState("");
  const [rentStartDay, setRentStartDay] = useState("1");
  const [rentEndDay, setRentEndDay] = useState("5");
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [ownerLivesInPG, setOwnerLivesInPG] = useState(false);
  const [securityDepositEnabled, setSecurityDepositEnabled] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Action Confirmation Modal (Delete / Deactivate)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedPg, setSelectedPg] = useState<OrganizationPgItem | null>(null);
  const [isActionPending, setIsActionPending] = useState(false);

  const loadPgs = useCallback(async () => {
    try {
      const data = await getOrganizationPgs();
      setPgs(data);
    } catch (err) {
      console.error("Failed to load organization PGs:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPgs();
  }, [loadPgs]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPgs();
  };

  const handleAutoDetectLocation = async () => {
    setIsLocating(true);
    try {
      if (!Location || typeof Location.requestForegroundPermissionsAsync !== "function") {
        toast.show("GPS auto-detect requires a full app build. Please type coordinates manually.", "info");
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        toast.show("Location permission denied. Please enter coordinates manually.", "error");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setLatitude(Number(loc.coords.latitude.toFixed(6)));
      setLongitude(Number(loc.coords.longitude.toFixed(6)));
      toast.show("GPS coordinates auto-detected!", "success");
    } catch {
      toast.show("Could not fetch current GPS location. Please enter manually.", "error");
    } finally {
      setIsLocating(false);
    }
  };

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      toast.show("Please allow photo access to upload branch photo.", "error");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.85,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    setPhoto({
      uri: asset.uri,
      name: asset.fileName ?? `pg-${Date.now()}.jpg`,
      type: asset.mimeType ?? "image/jpeg",
    });
  };

  const resetAddForm = () => {
    setName("");
    setAddress("");
    setPhoto(undefined);
    setLatitude(undefined);
    setLongitude(undefined);
    setGateOpeningTime("");
    setGateClosingTime("");
    setRentStartDay("1");
    setRentEndDay("5");
    setOwnerName("");
    setOwnerPhone("");
    setOwnerEmail("");
    setOwnerLivesInPG(false);
    setSecurityDepositEnabled(false);
  };

  const handleCreatePg = async () => {
    if (!name.trim() || !address.trim()) {
      toast.show("Please provide a PG name and address.", "error");
      return;
    }

    setIsSaving(true);
    try {
      await createOrganizationPg({
        name: name.trim(),
        address: address.trim(),
        latitude,
        longitude,
        gateOpeningTime: gateOpeningTime.trim() || undefined,
        gateClosingTime: gateClosingTime.trim() || undefined,
        rentStartDay: rentStartDay ? Number(rentStartDay) : 1,
        rentEndDay: rentEndDay ? Number(rentEndDay) : 5,
        ownerName: ownerName.trim() || undefined,
        ownerPhone: ownerPhone.trim() || undefined,
        ownerEmail: ownerEmail.trim() || undefined,
        ownerLivesInPG,
        securityDepositEnabled,
        photo,
      });
      toast.show(`'${name}' has been successfully added to your organization!`, "success");
      setAddModalOpen(false);
      resetAddForm();
      loadPgs();
    } catch (err: any) {
      toast.show(
        err?.response?.data?.message || "Check your subscription limits or network connection.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!selectedPg) return;
    const hasManager = Boolean(selectedPg.managers && selectedPg.managers.length > 0);
    setIsActionPending(true);
    try {
      if (selectedPg.status === "DEACTIVATED") {
        await activatePg(selectedPg.id);
        toast.show(`'${selectedPg.name}' has been reactivated!`, "success");
      } else if (hasManager) {
        // PG has manager -> Deactivate PG directly without affecting organization
        await deactivatePg(selectedPg.id);
        toast.show(`'${selectedPg.name}' has been deactivated. Manager access is suspended.`, "info");
      } else {
        // PG has no manager -> Soft delete PG directly without affecting organization
        await softDeletePg(selectedPg.id);
        toast.show(`'${selectedPg.name}' has been deleted from your organization.`, "success");
      }
      setConfirmModalOpen(false);
      setSelectedPg(null);
      loadPgs();
    } catch (err: any) {
      toast.show(err?.response?.data?.message || "Failed to complete action.", "error");
    } finally {
      setIsActionPending(false);
    }
  };

  const managePg = (pg: OrganizationPgItem) => {
    switchPg(pg.id, pg.name, pg.securityDepositEnabled ?? false);
    router.push("/pg-owner");
  };

  return (
    <View className="flex-1 bg-app-bg" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#2563EB"]} />}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-text-secondary">
              Multi-PG Management
            </Text>
            <Text className="font-fraunces text-3xl font-bold text-text-heading mt-1">Properties ({pgs.length})</Text>
          </View>
          <Pressable
            onPress={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-brand-navy items-center justify-center flex-row gap-1.5 shadow-xs"
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text className="font-inter font-semibold text-xs text-white">Add PG</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : pgs.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-card-border items-center">
            <Ionicons name="business-outline" size={48} color="#94A3B8" />
            <Text className="font-inter font-semibold text-text-heading text-base mt-3">No properties added yet</Text>
            <Pressable
              onPress={() => setAddModalOpen(true)}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-brand-navy"
            >
              <Text className="font-inter font-semibold text-xs text-white">Add Your First PG</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-4 mb-6">
            {pgs.map((pg) => (
              <View key={pg.id} className="bg-white rounded-3xl p-5 border border-card-border shadow-xs">
                {/* Status & Name */}
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-lg text-text-heading">{pg.name}</Text>
                    <Text className="font-inter text-xs text-text-secondary mt-0.5" numberOfLines={1}>
                      {pg.address}
                    </Text>
                  </View>
                  <View
                    className={`px-3 py-1 rounded-full border ${
                      pg.status === "ACTIVE"
                        ? "bg-emerald-soft border-emerald-accent/20"
                        : pg.status === "SUSPENDED"
                        ? "bg-rose-soft border-rose/20"
                        : "bg-slate/10 border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        pg.status === "ACTIVE"
                          ? "text-emerald-accent"
                          : pg.status === "SUSPENDED"
                          ? "text-rose"
                          : "text-text-secondary"
                      }`}
                    >
                      {pg.status}
                    </Text>
                  </View>
                </View>

                {/* Deletion Request Status Banner */}
                {pg.pendingDeletionRequest && pg.pendingDeletionRequest.status === "PENDING" ? (
                  <View className="bg-rose-soft rounded-2xl p-3 border border-rose/20 mb-4 flex-row items-center gap-2">
                    <Ionicons name="warning-outline" size={18} color="#DC2626" />
                    <View className="flex-1">
                      <Text className="font-inter font-bold text-xs text-rose">
                        Deletion Request: {pg.pendingDeletionRequest.status}
                      </Text>
                      <Text className="font-inter text-[11px] text-text-secondary mt-0.5">
                        {pg.pendingDeletionRequest.reason}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Property Stats */}
                <View className="flex-row justify-between bg-app-bg rounded-2xl p-3.5 border border-card-border mb-4">
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-text-heading">{pg.activeMembers}</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Members</Text>
                  </View>
                  <View className="items-center flex-1 border-l border-r border-card-border">
                    <Text className="font-fraunces font-bold text-base text-text-heading">{pg.totalRooms}</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Rooms</Text>
                  </View>
                  <View className="items-center flex-1 border-r border-card-border">
                    <Text className="font-fraunces font-bold text-base text-brand-blue">{pg.occupancyPercentage}%</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Occupancy</Text>
                  </View>
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-text-heading">{pg.managers?.length ?? 0}</Text>
                    <Text className="font-inter text-[10px] text-text-secondary">Managers</Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => managePg(pg)}
                    className="flex-1 h-11 rounded-2xl bg-brand-blue active:bg-brand-blue-hover items-center justify-center flex-row gap-2"
                  >
                    <Text className="font-inter font-semibold text-xs text-white">Switch & Manage</Text>
                    <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                  </Pressable>

                  {/* All deactivate/delete actions are rendered as Delete button */}
                  {pg.status !== "DELETED" && (
                    <Pressable
                      onPress={() => {
                        setSelectedPg(pg);
                        setConfirmModalOpen(true);
                      }}
                      className="px-3.5 h-11 rounded-2xl bg-rose-soft border border-rose/20 items-center justify-center flex-row gap-1.5 active:opacity-75"
                    >
                      <Ionicons name="trash-outline" size={16} color="#DC2626" />
                      <Text className="font-inter font-bold text-xs text-rose">
                        {pg.status === "DEACTIVATED" ? "Reactivate" : "Delete"}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add PG Modal */}
      <Modal visible={addModalOpen} animationType="slide" transparent onRequestClose={() => setAddModalOpen(false)}>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-[90%] border-t border-card-border">
            <View className="flex-row items-center justify-between mb-4">
              <View>
                <Text className="font-fraunces text-2xl font-bold text-text-heading">Add New PG Branch</Text>
                <Text className="font-inter text-xs text-text-secondary mt-0.5">
                  Configure branch details, timings, and location
                </Text>
              </View>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center active:opacity-70"
              >
                <Ionicons name="close" size={20} color="#0F172A" />
              </Pressable>
            </View>

            <ScrollView className="mb-4" showsVerticalScrollIndicator={false}>
              {/* Branch Name & Address */}
              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">PG Branch Name *</Text>
              <TextInput
                placeholder="e.g. Royal Stays - Campus Branch"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Full Property Address *</Text>
              <TextInput
                placeholder="Street address, landmark, area & city"
                placeholderTextColor="#94A3B8"
                value={address}
                onChangeText={setAddress}
                multiline
                className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm min-h-[70px] mb-3"
                textAlignVertical="top"
              />

              {/* Property Photo */}
              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Branch Photo (Optional)</Text>
              <Pressable
                onPress={pickPhoto}
                className="rounded-xl border border-card-border bg-slate/5 overflow-hidden mb-3 active:opacity-80"
              >
                {photo ? (
                  <View className="relative">
                    <Image source={{ uri: photo.uri }} className="h-32 w-full" resizeMode="cover" />
                    <Pressable
                      onPress={() => setPhoto(undefined)}
                      className="absolute top-2 right-2 bg-black/60 px-2.5 py-1 rounded-full flex-row items-center"
                    >
                      <Ionicons name="trash-outline" size={13} color="#FFF" />
                      <Text className="text-white text-[11px] font-inter ml-1">Remove</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View className="h-20 items-center justify-center border-dashed border border-slate/30 rounded-xl">
                    <Ionicons name="camera-outline" size={20} color="#64748B" />
                    <Text className="font-inter font-semibold text-xs text-text-heading mt-1">Upload Photo</Text>
                  </View>
                )}
              </Pressable>

              {/* GPS Coordinates with Auto-detect */}
              <View className="p-3 bg-slate/5 rounded-2xl border border-card-border mb-3">
                <View className="flex-row items-center justify-between mb-1.5">
                  <View className="flex-row items-center">
                    <Ionicons name="location" size={15} color="#1B2A4C" />
                    <Text className="font-inter font-semibold text-xs text-text-heading ml-1">
                      GPS Coordinates
                    </Text>
                  </View>
                  <Pressable
                    onPress={handleAutoDetectLocation}
                    disabled={isLocating}
                    className="flex-row items-center bg-brand-blue/10 px-2.5 py-1 rounded-lg border border-brand-blue/30 active:opacity-75"
                  >
                    {isLocating ? (
                      <ActivityIndicator size="small" color="#2563EB" />
                    ) : (
                      <>
                        <Ionicons name="navigate" size={12} color="#2563EB" />
                        <Text className="font-inter font-semibold text-[11px] text-brand-blue ml-1">
                          Auto-Detect GPS
                        </Text>
                      </>
                    )}
                  </Pressable>
                </View>
                <View className="flex-row gap-2">
                  <View className="flex-1">
                    <TextInput
                      placeholder="Latitude"
                      placeholderTextColor="#94A3B8"
                      value={latitude !== undefined ? String(latitude) : ""}
                      onChangeText={(t) => setLatitude(t ? Number(t) : undefined)}
                      keyboardType="decimal-pad"
                      className="bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                    />
                  </View>
                  <View className="flex-1">
                    <TextInput
                      placeholder="Longitude"
                      placeholderTextColor="#94A3B8"
                      value={longitude !== undefined ? String(longitude) : ""}
                      onChangeText={(t) => setLongitude(t ? Number(t) : undefined)}
                      keyboardType="decimal-pad"
                      className="bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                    />
                  </View>
                </View>
              </View>

              {/* Gate Timings */}
              <View className="flex-row gap-3 mb-3">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Gate Opens</Text>
                  <TextInput
                    placeholder="06:00 AM"
                    placeholderTextColor="#94A3B8"
                    value={gateOpeningTime}
                    onChangeText={setGateOpeningTime}
                    className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm"
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Gate Closes</Text>
                  <TextInput
                    placeholder="10:30 PM"
                    placeholderTextColor="#94A3B8"
                    value={gateClosingTime}
                    onChangeText={setGateClosingTime}
                    className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm"
                  />
                </View>
              </View>

              {/* Rent Cycle Window */}
              <View className="p-3 bg-slate/5 rounded-2xl border border-card-border mb-3">
                <View className="flex-row items-center mb-1">
                  <Ionicons name="calendar-outline" size={15} color="#1B2A4C" />
                  <Text className="font-inter font-semibold text-xs text-text-heading ml-1">
                    Monthly Rent Payment Window
                  </Text>
                </View>
                <View className="flex-row gap-2 mt-1">
                  <View className="flex-1">
                    <Text className="font-inter text-[10px] text-text-muted mb-0.5">Start Day (1-31)</Text>
                    <TextInput
                      placeholder="1"
                      placeholderTextColor="#94A3B8"
                      value={rentStartDay}
                      onChangeText={setRentStartDay}
                      keyboardType="number-pad"
                      className="bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="font-inter text-[10px] text-text-muted mb-0.5">End Day (1-31)</Text>
                    <TextInput
                      placeholder="5"
                      placeholderTextColor="#94A3B8"
                      value={rentEndDay}
                      onChangeText={setRentEndDay}
                      keyboardType="number-pad"
                      className="bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                    />
                  </View>
                </View>
              </View>

              {/* Branch Caretaker / Manager Info */}
              <View className="p-3 bg-slate/5 rounded-2xl border border-card-border mb-3">
                <View className="flex-row items-center mb-2">
                  <Ionicons name="person-outline" size={15} color="#1B2A4C" />
                  <Text className="font-inter font-semibold text-xs text-text-heading ml-1">
                    Branch Caretaker / Contact (Optional)
                  </Text>
                </View>
                <TextInput
                  placeholder="Caretaker full name"
                  placeholderTextColor="#94A3B8"
                  value={ownerName}
                  onChangeText={setOwnerName}
                  className="bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading mb-2"
                />
                <View className="flex-row gap-2 mb-2">
                  <TextInput
                    placeholder="Phone number"
                    placeholderTextColor="#94A3B8"
                    value={ownerPhone}
                    onChangeText={setOwnerPhone}
                    keyboardType="phone-pad"
                    className="flex-1 bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                  />
                  <TextInput
                    placeholder="Email address"
                    placeholderTextColor="#94A3B8"
                    value={ownerEmail}
                    onChangeText={setOwnerEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    className="flex-1 bg-white rounded-lg border border-card-border px-2.5 py-2 font-inter text-xs text-text-heading"
                  />
                </View>
                <View className="flex-row items-center justify-between pt-1">
                  <Text className="font-inter text-xs text-text-secondary">Caretaker lives on premises?</Text>
                  <View className="flex-row gap-1.5">
                    <Pressable
                      onPress={() => setOwnerLivesInPG(true)}
                      className={`px-3 py-1 rounded-lg border ${
                        ownerLivesInPG ? "bg-brand-blue border-brand-blue" : "bg-white border-card-border"
                      }`}
                    >
                      <Text className={`font-inter text-xs ${ownerLivesInPG ? "text-white font-semibold" : "text-text-heading"}`}>
                        Yes
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setOwnerLivesInPG(false)}
                      className={`px-3 py-1 rounded-lg border ${
                        !ownerLivesInPG ? "bg-brand-blue border-brand-blue" : "bg-white border-card-border"
                      }`}
                    >
                      <Text className={`font-inter text-xs ${!ownerLivesInPG ? "text-white font-semibold" : "text-text-heading"}`}>
                        No
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>

              {/* Security Deposit Toggle */}
              <View className="mb-4 bg-slate/5 p-3 rounded-2xl border border-card-border">
                <Text className="font-inter font-semibold text-text-heading text-xs mb-1">
                  Security Deposit Tracking
                </Text>
                <Text className="font-inter text-[11px] text-text-muted mb-2.5">
                  Track deposit amounts and collection status for members of this PG.
                </Text>
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => setSecurityDepositEnabled(true)}
                    className={`flex-1 py-2 rounded-xl items-center border ${
                      securityDepositEnabled
                        ? "bg-brand-blue border-brand-blue"
                        : "bg-white border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-xs font-semibold ${
                        securityDepositEnabled ? "text-white" : "text-text-heading"
                      }`}
                    >
                      Enabled
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setSecurityDepositEnabled(false)}
                    className={`flex-1 py-2 rounded-xl items-center border ${
                      !securityDepositEnabled
                        ? "bg-brand-blue border-brand-blue"
                        : "bg-white border-card-border"
                    }`}
                  >
                    <Text
                      className={`font-inter text-xs font-semibold ${
                        !securityDepositEnabled ? "text-white" : "text-text-heading"
                      }`}
                    >
                      Disabled
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleCreatePg}
                className="h-12 rounded-2xl bg-brand-blue active:bg-brand-blue-hover items-center justify-center shadow-xs mb-4"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-white">Create Property</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Delete / Deactivate Confirmation Modal */}
      <Modal visible={confirmModalOpen} animationType="fade" transparent onRequestClose={() => setConfirmModalOpen(false)}>
        <View className="flex-1 bg-black/60 items-center justify-center p-5">
          <View className="bg-white w-full max-w-sm rounded-3xl p-6 border border-card-border shadow-xl">
            <View className="w-12 h-12 rounded-2xl bg-rose-soft items-center justify-center self-center mb-4">
              <Ionicons name="alert-circle-outline" size={26} color="#DC2626" />
            </View>

            <Text className="font-fraunces text-xl font-bold text-text-heading text-center mb-2">
              {selectedPg?.status === "DEACTIVATED"
                ? "Reactivate Property"
                : selectedPg?.managers && selectedPg.managers.length > 0
                ? "Deactivate Property"
                : "Delete Property"}
            </Text>

            <Text className="font-inter text-xs text-text-secondary text-center leading-relaxed mb-5">
              {selectedPg?.status === "DEACTIVATED" ? (
                <>Reactivate <Text className="font-bold text-text-heading">{selectedPg?.name}</Text> to resume normal operations.</>
              ) : selectedPg?.managers && selectedPg.managers.length > 0 ? (
                <>
                  <Text className="font-bold text-text-heading">{selectedPg?.name}</Text> has{" "}
                  <Text className="font-bold text-rose">{selectedPg.managers.length} manager(s)</Text> assigned (
                  {selectedPg.managers.map((m) => m.name).join(", ")}).
                  {"\n\n"}
                  Deactivating this PG will suspend branch operations and pause manager logins. It will <Text className="font-bold text-text-heading">NOT</Text> affect your organization account.
                </>
              ) : (
                <>
                  Are you sure you want to delete <Text className="font-bold text-text-heading">{selectedPg?.name}</Text>?
                  {"\n\n"}
                  This property has no managers assigned and will be removed from your active properties. This will <Text className="font-bold text-text-heading">NOT</Text> affect your organization account.
                </>
              )}
            </Text>

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => {
                  setConfirmModalOpen(false);
                  setSelectedPg(null);
                }}
                disabled={isActionPending}
                className="flex-1 h-12 rounded-xl bg-white border border-card-border items-center justify-center active:opacity-70"
              >
                <Text className="font-inter font-semibold text-xs text-text-heading">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleConfirmAction}
                disabled={isActionPending}
                className="flex-1 h-12 rounded-xl bg-rose items-center justify-center active:opacity-90 flex-row gap-1.5"
              >
                {isActionPending ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="font-inter font-bold text-xs text-white">
                    {selectedPg?.status === "DEACTIVATED"
                      ? "Yes, Reactivate"
                      : selectedPg?.managers && selectedPg.managers.length > 0
                      ? "Yes, Deactivate"
                      : "Yes, Delete"}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
