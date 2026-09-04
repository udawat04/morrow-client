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
import {
  getOrganizationManagers,
  getOrganizationPgs,
  createOrganizationManager,
  deleteOrganizationManager,
  type OrganizationManagerItem,
  type OrganizationPgItem,
} from "../../../src/api/organization.api";

export default function OrganizationManagersScreen() {
  const [managers, setManagers] = useState<OrganizationManagerItem[]>([]);
  const [pgs, setPgs] = useState<OrganizationPgItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Create Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedPgIds, setSelectedPgIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [mgrList, pgList] = await Promise.all([
        getOrganizationManagers(),
        getOrganizationPgs(),
      ]);
      setManagers(mgrList);
      setPgs(pgList);
    } catch (err) {
      console.error("Failed to load managers:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const togglePgSelection = (pgId: string) => {
    if (selectedPgIds.includes(pgId)) {
      setSelectedPgIds(selectedPgIds.filter((id) => id !== pgId));
    } else {
      setSelectedPgIds([...selectedPgIds, pgId]);
    }
  };

  const handleCreateManager = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      Alert.alert("Required Fields", "Please fill in all manager credentials.");
      return;
    }

    if (selectedPgIds.length === 0) {
      Alert.alert("Assign Property", "Please select at least one PG for this manager.");
      return;
    }

    setIsSaving(true);
    try {
      await createOrganizationManager({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        assignedPgIds: selectedPgIds,
      });
      Alert.alert("Manager Created", `Account created for '${name}'. They can now log in using these credentials.`);
      setModalOpen(false);
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setSelectedPgIds([]);
      loadData();
    } catch (err: any) {
      Alert.alert("Unable to Create Manager", err?.response?.data?.message || "Check your manager limits or network connection.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRevokeManager = (mgr: OrganizationManagerItem) => {
    Alert.alert(
      "Revoke Access",
      `Are you sure you want to revoke manager access for '${mgr.name}'?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Revoke Access",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteOrganizationManager(mgr.id);
              loadData();
            } catch (err: any) {
              Alert.alert("Failed", err?.response?.data?.message || "Could not revoke access.");
            }
          },
        },
      ],
    );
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
              Staff & Delegated Access
            </Text>
            <Text className="font-fraunces text-3xl text-ink mt-1">PG Managers ({managers.length})</Text>
          </View>
          <Pressable
            onPress={() => {
              setSelectedPgIds(pgs.map((p) => p.id));
              setModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-2xl bg-ink items-center justify-center flex-row gap-1.5 shadow-sm"
          >
            <Ionicons name="person-add" size={16} color="#FAF7F1" />
            <Text className="font-inter font-semibold text-xs text-parchment">Add Manager</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#1B2A4C" />
          </View>
        ) : managers.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="people-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No managers created</Text>
            <Text className="font-inter text-slate text-xs text-center mt-1">
              Add managers to handle daily operations across individual or multiple PGs.
            </Text>
            <Pressable
              onPress={() => {
                setSelectedPgIds(pgs.map((p) => p.id));
                setModalOpen(true);
              }}
              className="mt-4 px-5 py-2.5 rounded-2xl bg-ink"
            >
              <Text className="font-inter font-semibold text-xs text-parchment">Add First Manager</Text>
            </Pressable>
          </View>
        ) : (
          <View className="gap-4 mb-6">
            {managers.map((mgr) => (
              <View key={mgr.id} className="bg-white rounded-3xl p-5 border border-slate/15 shadow-sm">
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-lg text-ink">{mgr.name}</Text>
                    <Text className="font-inter text-xs text-slate mt-0.5">{mgr.email} • {mgr.phone || "No phone"}</Text>
                  </View>
                  <View
                    className={`px-3 py-1 rounded-full ${
                      mgr.status === "ACTIVE" ? "bg-forest/10" : "bg-rust/10"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        mgr.status === "ACTIVE" ? "text-forest" : "text-rust"
                      }`}
                    >
                      {mgr.status}
                    </Text>
                  </View>
                </View>

                {/* Assigned PGs */}
                <View className="bg-parchment rounded-2xl p-3 border border-slate/15 mb-3">
                  <Text className="font-inter font-semibold text-xs text-slate mb-2">
                    Assigned Properties ({mgr.assignedPgs?.length ?? 0}):
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {mgr.assignedPgs?.map((pg) => (
                      <View key={pg.id} className="bg-white px-2.5 py-1 rounded-lg border border-slate/20">
                        <Text className="font-inter text-xs font-semibold text-ink">{pg.name}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Footer Controls */}
                <View className="flex-row items-center justify-between pt-2 border-t border-slate/10">
                  <Text className="font-inter text-[11px] text-slate">
                    Last active: {mgr.lastLoginAt ? new Date(mgr.lastLoginAt).toLocaleDateString() : "Never"}
                  </Text>
                  <Pressable
                    onPress={() => handleRevokeManager(mgr)}
                    className="px-3 py-1.5 rounded-xl bg-rust/10 border border-rust/20"
                  >
                    <Text className="font-inter font-semibold text-xs text-rust">Revoke Access</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create Manager Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl text-ink">Add PG Manager</Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            <ScrollView className="mb-4">
              <Text className="font-inter font-semibold text-ink text-xs mb-1">Full Name *</Text>
              <TextInput
                placeholder="Manager Name"
                placeholderTextColor="#5B6478"
                value={name}
                onChangeText={setName}
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Email Address *</Text>
              <TextInput
                placeholder="manager@domain.com"
                placeholderTextColor="#5B6478"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Phone Number *</Text>
              <TextInput
                placeholder="9876543210"
                placeholderTextColor="#5B6478"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Login Password *</Text>
              <TextInput
                placeholder="Create secure password"
                placeholderTextColor="#5B6478"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-4"
              />

              {/* PG Assignment Checkbox List */}
              <Text className="font-inter font-semibold text-ink text-xs mb-2">Assign Properties *</Text>
              <View className="gap-2 mb-4">
                {pgs.map((pg) => {
                  const isSelected = selectedPgIds.includes(pg.id);
                  return (
                    <Pressable
                      key={pg.id}
                      onPress={() => togglePgSelection(pg.id)}
                      className={`p-3 rounded-xl border flex-row items-center justify-between ${
                        isSelected ? "bg-white border-ink" : "bg-white/60 border-slate/20"
                      }`}
                    >
                      <View className="flex-1 pr-2">
                        <Text className="font-inter font-semibold text-sm text-ink">{pg.name}</Text>
                        <Text className="font-inter text-slate text-xs" numberOfLines={1}>{pg.address}</Text>
                      </View>
                      <Ionicons
                        name={isSelected ? "checkbox" : "square-outline"}
                        size={20}
                        color={isSelected ? "#1B2A4C" : "#5B6478"}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleCreateManager}
                className="h-12 rounded-2xl bg-ink items-center justify-center shadow-sm"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">Create Manager</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
