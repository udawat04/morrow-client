import { useEffect, useState, useCallback } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  getOrganizationPgs,
  createOrganizationPg,
  requestPgDeletion,
  type OrganizationPgItem,
} from "../../../src/api/organization.api";
import { useAuth } from "../../../src/auth/auth-context";

export default function OrganizationPgsScreen() {
  const { switchPg } = useAuth();
  const [pgs, setPgs] = useState<OrganizationPgItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Add PG Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [gateOpeningTime, setGateOpeningTime] = useState("");
  const [gateClosingTime, setGateClosingTime] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Delete Request Modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedPg, setSelectedPg] = useState<OrganizationPgItem | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleCreatePg = async () => {
    if (!name.trim() || !address.trim()) {
      Alert.alert("Required Fields", "Please provide a PG name and address.");
      return;
    }

    setIsSaving(true);
    try {
      await createOrganizationPg({
        name: name.trim(),
        address: address.trim(),
        ownerPhone: ownerPhone.trim() || undefined,
        gateOpeningTime: gateOpeningTime.trim() || undefined,
        gateClosingTime: gateClosingTime.trim() || undefined,
      });
      Alert.alert("Property Added", `'${name}' has been successfully added to your organization.`);
      setAddModalOpen(false);
      setName("");
      setAddress("");
      setOwnerPhone("");
      setGateOpeningTime("");
      setGateClosingTime("");
      loadPgs();
    } catch (err: any) {
      Alert.alert("Unable to Add PG", err?.response?.data?.message || "Check your subscription limits or network connection.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestDeletion = async () => {
    if (!selectedPg) return;
    if (!deleteReason.trim() || deleteReason.trim().length < 5) {
      Alert.alert("Reason Required", "Please provide a detailed reason for requesting deletion.");
      return;
    }

    setIsDeleting(true);
    try {
      await requestPgDeletion(selectedPg.id, deleteReason.trim());
      Alert.alert(
        "Deletion Requested",
        "Your deletion request has been submitted to the Super Admin. The property will remain active until approved and deactivated.",
      );
      setDeleteModalOpen(false);
      setSelectedPg(null);
      setDeleteReason("");
      loadPgs();
    } catch (err: any) {
      Alert.alert("Request Failed", err?.response?.data?.message || "Failed to submit deletion request.");
    } finally {
      setIsDeleting(false);
    }
  };

  const managePg = (pg: OrganizationPgItem) => {
    switchPg(pg.id, pg.name);
    router.push("/pg-owner");
  };

  return (
    <View className="flex-1 bg-app-bg">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-12 pb-20"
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
                {pg.pendingDeletionRequest ? (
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
                    className="flex-1 h-11 rounded-2xl bg-brand-blue active:bg-brand-blue-hover items-center justify-center flex-row gap-2 shadow-xs"
                  >
                    <Text className="font-inter font-semibold text-xs text-white">Switch & Manage</Text>
                    <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                  </Pressable>

                  {!pg.pendingDeletionRequest && pg.status !== "DEACTIVATED" ? (
                    <Pressable
                      onPress={() => {
                        setSelectedPg(pg);
                        setDeleteReason("");
                        setDeleteModalOpen(true);
                      }}
                      className="w-11 h-11 rounded-2xl bg-rose-soft border border-rose/20 items-center justify-center"
                    >
                      <Ionicons name="trash-outline" size={18} color="#DC2626" />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add PG Modal */}
      <Modal visible={addModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl p-6 max-h-[85%] border-t border-card-border">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl font-bold text-text-heading">Add New Property</Text>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#0F172A" />
              </Pressable>
            </View>

            <ScrollView className="mb-4">
              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">PG Name *</Text>
              <TextInput
                placeholder="e.g. Royal Stays - Campus Branch"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Address *</Text>
              <TextInput
                placeholder="Full street address, city, pin code"
                placeholderTextColor="#94A3B8"
                value={address}
                onChangeText={setAddress}
                multiline
                className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm min-h-[70px] mb-3"
                textAlignVertical="top"
              />

              <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Property Phone (Optional)</Text>
              <TextInput
                placeholder="Phone for on-site inquiries"
                placeholderTextColor="#94A3B8"
                value={ownerPhone}
                onChangeText={setOwnerPhone}
                keyboardType="phone-pad"
                className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm mb-3"
              />

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Gate Opens</Text>
                  <TextInput
                    placeholder="06:00"
                    placeholderTextColor="#94A3B8"
                    value={gateOpeningTime}
                    onChangeText={setGateOpeningTime}
                    className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm"
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-text-heading text-xs mb-1">Gate Closes</Text>
                  <TextInput
                    placeholder="22:30"
                    placeholderTextColor="#94A3B8"
                    value={gateClosingTime}
                    onChangeText={setGateClosingTime}
                    className="bg-white rounded-xl border border-card-border px-3.5 py-2.5 font-inter text-text-heading text-sm"
                  />
                </View>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleCreatePg}
                className="h-12 rounded-2xl bg-brand-blue active:bg-brand-blue-hover items-center justify-center shadow-xs"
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

      {/* Delete Request Modal */}
      <Modal visible={deleteModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-3xl p-6 border-t border-card-border">
            <View className="flex-row items-center gap-2 mb-2">
              <Ionicons name="trash-outline" size={22} color="#DC2626" />
              <Text className="font-fraunces text-2xl font-bold text-rose">Request PG Deletion</Text>
            </View>

            <Text className="font-inter text-text-secondary text-xs mb-4">
              Submit a formal deletion request for <Text className="font-bold text-text-heading">{selectedPg?.name}</Text>.
              A Super Admin will review your request before permanently removing the property.
            </Text>

            <Text className="font-inter font-semibold text-text-heading text-xs mb-1.5">Reason for Deletion *</Text>
            <TextInput
              placeholder="e.g. Lease expired / Property sold / Merging with another branch"
              placeholderTextColor="#94A3B8"
              value={deleteReason}
              onChangeText={setDeleteReason}
              multiline
              numberOfLines={3}
              className="bg-white rounded-xl border border-card-border p-3.5 font-inter text-text-heading text-sm min-h-[90px] mb-4"
              textAlignVertical="top"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-card-border items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-text-heading">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isDeleting}
                onPress={handleRequestDeletion}
                className="flex-1 h-12 rounded-xl bg-rose items-center justify-center shadow-xs"
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-white">Submit Request</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
