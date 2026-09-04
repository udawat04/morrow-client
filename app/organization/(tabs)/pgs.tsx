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
    <View className="flex-1 bg-parchment">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-12 pb-20"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
              Multi-PG Management
            </Text>
            <Text className="font-fraunces text-3xl text-ink mt-1">Properties ({pgs.length})</Text>
          </View>
          <Pressable
            onPress={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-2xl bg-ink items-center justify-center flex-row gap-1.5 shadow-sm"
          >
            <Ionicons name="add" size={18} color="#FAF7F1" />
            <Text className="font-inter font-semibold text-xs text-parchment">Add PG</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#1B2A4C" />
          </View>
        ) : pgs.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="business-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No properties added yet</Text>
            <Pressable
              onPress={() => setAddModalOpen(true)}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-ink"
            >
              <Text className="font-inter font-semibold text-xs text-parchment">Add Your First PG</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-4 mb-6">
            {pgs.map((pg) => (
              <View key={pg.id} className="bg-white rounded-3xl p-5 border border-slate/15 shadow-sm">
                {/* Status & Name */}
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-lg text-ink">{pg.name}</Text>
                    <Text className="font-inter text-xs text-slate mt-0.5" numberOfLines={1}>
                      {pg.address}
                    </Text>
                  </View>
                  <View
                    className={`px-3 py-1 rounded-full ${
                      pg.status === "ACTIVE"
                        ? "bg-forest/10"
                        : pg.status === "SUSPENDED"
                        ? "bg-rust/10"
                        : "bg-slate/20"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        pg.status === "ACTIVE"
                          ? "text-forest"
                          : pg.status === "SUSPENDED"
                          ? "text-rust"
                          : "text-slate"
                      }`}
                    >
                      {pg.status}
                    </Text>
                  </View>
                </View>

                {/* Deletion Request Status Banner */}
                {pg.pendingDeletionRequest ? (
                  <View className="bg-rust/10 rounded-2xl p-3 border border-rust/30 mb-4 flex-row items-center gap-2">
                    <Ionicons name="warning-outline" size={18} color="#C1502E" />
                    <View className="flex-1">
                      <Text className="font-inter font-bold text-xs text-rust">
                        Deletion Request: {pg.pendingDeletionRequest.status}
                      </Text>
                      <Text className="font-inter text-[11px] text-slate mt-0.5">
                        {pg.pendingDeletionRequest.reason}
                      </Text>
                    </View>
                  </View>
                ) : null}

                {/* Property Stats */}
                <View className="flex-row justify-between bg-parchment rounded-2xl p-3.5 border border-slate/15 mb-4">
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-ink">{pg.activeMembers}</Text>
                    <Text className="font-inter text-[10px] text-slate">Tenants</Text>
                  </View>
                  <View className="items-center flex-1 border-l border-r border-slate/20">
                    <Text className="font-fraunces font-bold text-base text-ink">{pg.totalRooms}</Text>
                    <Text className="font-inter text-[10px] text-slate">Rooms</Text>
                  </View>
                  <View className="items-center flex-1 border-r border-slate/20">
                    <Text className="font-fraunces font-bold text-base text-gold">{pg.occupancyPercentage}%</Text>
                    <Text className="font-inter text-[10px] text-slate">Occupancy</Text>
                  </View>
                  <View className="items-center flex-1">
                    <Text className="font-fraunces font-bold text-base text-ink">{pg.managers?.length ?? 0}</Text>
                    <Text className="font-inter text-[10px] text-slate">Managers</Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View className="flex-row gap-2">
                  <Pressable
                    onPress={() => managePg(pg)}
                    className="flex-1 h-11 rounded-2xl bg-ink items-center justify-center flex-row gap-2 shadow-sm"
                  >
                    <Text className="font-inter font-semibold text-xs text-parchment">Switch & Manage</Text>
                    <Ionicons name="arrow-forward" size={14} color="#FAF7F1" />
                  </Pressable>

                  {!pg.pendingDeletionRequest && pg.status !== "DEACTIVATED" ? (
                    <Pressable
                      onPress={() => {
                        setSelectedPg(pg);
                        setDeleteReason("");
                        setDeleteModalOpen(true);
                      }}
                      className="w-11 h-11 rounded-2xl bg-rust/10 border border-rust/30 items-center justify-center"
                    >
                      <Ionicons name="trash-outline" size={18} color="#C1502E" />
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
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl text-ink">Add New Property</Text>
              <Pressable
                onPress={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            <ScrollView className="mb-4">
              <Text className="font-inter font-semibold text-ink text-xs mb-1">PG Name *</Text>
              <TextInput
                placeholder="e.g. Royal Stays - Campus Branch"
                placeholderTextColor="#5B6478"
                value={name}
                onChangeText={setName}
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Address *</Text>
              <TextInput
                placeholder="Full street address, city, pin code"
                placeholderTextColor="#5B6478"
                value={address}
                onChangeText={setAddress}
                multiline
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm min-h-[70px] mb-3"
                textAlignVertical="top"
              />

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Property Phone (Optional)</Text>
              <TextInput
                placeholder="Phone for on-site inquiries"
                placeholderTextColor="#5B6478"
                value={ownerPhone}
                onChangeText={setOwnerPhone}
                keyboardType="phone-pad"
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Gate Opens</Text>
                  <TextInput
                    placeholder="06:00"
                    placeholderTextColor="#5B6478"
                    value={gateOpeningTime}
                    onChangeText={setGateOpeningTime}
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                  />
                </View>
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Gate Closes</Text>
                  <TextInput
                    placeholder="22:30"
                    placeholderTextColor="#5B6478"
                    value={gateClosingTime}
                    onChangeText={setGateClosingTime}
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                  />
                </View>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleCreatePg}
                className="h-12 rounded-2xl bg-ink items-center justify-center shadow-sm"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Create Property</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Delete Request Modal */}
      <Modal visible={deleteModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6">
            <View className="flex-row items-center gap-2 mb-2">
              <Ionicons name="trash-outline" size={22} color="#C1502E" />
              <Text className="font-fraunces text-2xl text-rust">Request PG Deletion</Text>
            </View>

            <Text className="font-inter text-slate text-xs mb-4">
              Submit a formal deletion request for <Text className="font-bold text-ink">{selectedPg?.name}</Text>.
              A Super Admin will review your request before permanently removing the property.
            </Text>

            <Text className="font-inter font-semibold text-ink text-xs mb-1.5">Reason for Deletion *</Text>
            <TextInput
              placeholder="e.g. Lease expired / Property sold / Merging with another branch"
              placeholderTextColor="#5B6478"
              value={deleteReason}
              onChangeText={setDeleteReason}
              multiline
              numberOfLines={3}
              className="bg-white rounded-xl border border-slate/25 p-3.5 font-inter text-ink text-sm min-h-[90px] mb-4"
              textAlignVertical="top"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setDeleteModalOpen(false)}
                className="flex-1 h-12 rounded-xl bg-white border border-slate/30 items-center justify-center"
              >
                <Text className="font-inter font-semibold text-sm text-ink">Cancel</Text>
              </Pressable>

              <Pressable
                disabled={isDeleting}
                onPress={handleRequestDeletion}
                className="flex-1 h-12 rounded-xl bg-rust items-center justify-center shadow-sm"
              >
                {isDeleting ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Submit Request</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
