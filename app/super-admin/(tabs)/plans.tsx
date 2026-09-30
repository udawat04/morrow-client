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
  getSuperAdminPlans,
  createSuperAdminPlan,
  updateSuperAdminPlan,
  updateSuperAdminPlanStatus,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SuperAdminPlansScreen() {
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<"SINGLE_PG" | "ORGANIZATION">("SINGLE_PG");
  const [price, setPrice] = useState("");
  const [maxPgs, setMaxPgs] = useState("1");
  const [maxMembers, setMaxMembers] = useState("50");
  const [maxRooms, setMaxRooms] = useState("20");
  const [maxManagers, setMaxManagers] = useState("2");
  const [isSaving, setIsSaving] = useState(false);

  const loadPlans = useCallback(async () => {
    try {
      const data = await getSuperAdminPlans();
      setPlans(data);
    } catch (err) {
      console.error("Failed to load plans:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const onRefresh = () => {
    setRefreshing(true);
    loadPlans();
  };

  const openCreateModal = () => {
    setIsEditing(false);
    setSelectedPlanId(null);
    setName("");
    setCode("");
    setType("SINGLE_PG");
    setPrice("499");
    setMaxPgs("1");
    setMaxMembers("50");
    setMaxRooms("20");
    setMaxManagers("2");
    setModalOpen(true);
  };

  const openEditModal = (plan: any) => {
    setIsEditing(true);
    setSelectedPlanId(plan.id || plan._id);
    setName(plan.name);
    setCode(plan.code);
    setType(plan.type);
    setPrice(String(plan.price));
    setMaxPgs(String(plan.maxPgs));
    setMaxMembers(String(plan.maxMembers));
    setMaxRooms(String(plan.maxRooms));
    setMaxManagers(String(plan.maxManagers));
    setModalOpen(true);
  };

  const handleSavePlan = async () => {
    if (!name.trim() || !code.trim() || !price) {
      Alert.alert("Required Fields", "Please provide a plan name, unique code, and price.");
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && selectedPlanId) {
        await updateSuperAdminPlan(selectedPlanId, {
          name: name.trim(),
          price: Number(price),
          maxPgs: Number(maxPgs),
          maxMembers: Number(maxMembers),
          maxRooms: Number(maxRooms),
          maxManagers: Number(maxManagers),
        });
        Alert.alert("Plan Updated", "Plan details updated successfully.");
      } else {
        await createSuperAdminPlan({
          name: name.trim(),
          code: code.trim().toLowerCase(),
          type,
          price: Number(price),
          maxPgs: Number(maxPgs),
          maxMembers: Number(maxMembers),
          maxRooms: Number(maxRooms),
          maxManagers: Number(maxManagers),
          billingPeriod: "MONTHLY",
        });
        Alert.alert("Plan Created", "New subscription plan created successfully.");
      }
      setModalOpen(false);
      loadPlans();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Failed to save plan.");
    } finally {
      setIsSaving(false);
    }
  };

  const togglePlanActive = async (plan: any) => {
    const nextActive = !plan.isActive;
    try {
      await updateSuperAdminPlanStatus(plan.id || plan._id, nextActive);
      loadPlans();
    } catch (err: any) {
      Alert.alert("Error", err?.response?.data?.message || "Could not update plan status.");
    }
  };

  return (
    <View className="flex-1 bg-parchment" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: (insets.bottom > 0 ? insets.bottom : 12) + 88,
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1B2A4C"]} />}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between mb-6">
          <View>
            <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
              Platform Subscriptions
            </Text>
            <Text className="font-fraunces text-3xl text-ink mt-1">Plans & Limits</Text>
          </View>
          <Pressable
            onPress={openCreateModal}
            className="px-4 py-2.5 rounded-2xl bg-ink items-center justify-center flex-row gap-1.5 shadow-sm"
          >
            <Ionicons name="add" size={18} color="#FAF7F1" />
            <Text className="font-inter font-semibold text-xs text-parchment">Create Plan</Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#1B2A4C" />
          </View>
        ) : plans.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="pricetags-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No plans configured</Text>
          </View>
        ) : (
          <View className="gap-4 mb-6">
            {plans.map((plan) => (
              <View key={plan.id} className="bg-white rounded-3xl p-5 border border-slate/15 shadow-sm">
                {/* Top Row */}
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-1 pr-3">
                    <View className="flex-row items-center gap-2">
                      <Text className="font-inter font-bold text-lg text-ink">{plan.name}</Text>
                      <View className="bg-slate/10 px-2 py-0.5 rounded-md">
                        <Text className="font-mono text-[10px] text-slate">{plan.code}</Text>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Ionicons
                        name={plan.type === "ORGANIZATION" ? "business-outline" : "home-outline"}
                        size={12}
                        color="#64748B"
                      />
                      <Text className="font-inter text-xs text-slate">
                        {plan.type === "ORGANIZATION" ? "Organization Plan" : "Single PG Plan"}
                      </Text>
                    </View>
                  </View>

                  <View className="items-end">
                    <Text className="font-fraunces font-bold text-2xl text-ink">₹{plan.price}</Text>
                    <Text className="font-inter text-[10px] text-slate">/ {plan.billingPeriod?.toLowerCase()}</Text>
                  </View>
                </View>

                {/* Plan Limits Grid */}
                <View className="bg-parchment rounded-2xl p-3.5 border border-slate/15 mb-4">
                  <View className="flex-row justify-between">
                    <View className="items-center flex-1">
                      <Text className="font-fraunces font-bold text-sm text-ink">{plan.maxPgs}</Text>
                      <Text className="font-inter text-[10px] text-slate">Max PGs</Text>
                    </View>
                    <View className="items-center flex-1 border-l border-r border-slate/20">
                      <Text className="font-fraunces font-bold text-sm text-ink">{plan.maxMembers}</Text>
                      <Text className="font-inter text-[10px] text-slate">Max Tenants</Text>
                    </View>
                    <View className="items-center flex-1 border-r border-slate/20">
                      <Text className="font-fraunces font-bold text-sm text-ink">{plan.maxRooms}</Text>
                      <Text className="font-inter text-[10px] text-slate">Max Rooms</Text>
                    </View>
                    <View className="items-center flex-1">
                      <Text className="font-fraunces font-bold text-sm text-ink">{plan.maxManagers}</Text>
                      <Text className="font-inter text-[10px] text-slate">Managers</Text>
                    </View>
                  </View>
                </View>

                {/* Footer Controls */}
                <View className="flex-row items-center justify-between pt-2 border-t border-slate/10">
                  <View className="flex-row items-center gap-2">
                    <View className={`w-2 h-2 rounded-full ${plan.isActive ? "bg-forest" : "bg-slate"}`} />
                    <Text className="font-inter text-xs text-slate">
                      {plan.activeSubscribers ?? 0} active subscribers
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => togglePlanActive(plan)}
                      className="px-3 py-1.5 rounded-xl border border-slate/20 bg-slate/5"
                    >
                      <Text className="font-inter font-semibold text-xs text-slate">
                        {plan.isActive ? "Deactivate" : "Activate"}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => openEditModal(plan)}
                      className="px-3 py-1.5 rounded-xl bg-ink"
                    >
                      <Text className="font-inter font-semibold text-xs text-parchment">Edit</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Create / Edit Plan Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl p-6 max-h-[85%]">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl text-ink">
                {isEditing ? "Edit Plan" : "Create New Plan"}
              </Text>
              <Pressable
                onPress={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            <ScrollView className="mb-4">
              <Text className="font-inter font-semibold text-ink text-xs mb-1">Plan Name</Text>
              <TextInput
                placeholder="e.g. Starter Pro"
                placeholderTextColor="#5B6478"
                value={name}
                onChangeText={setName}
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              {!isEditing ? (
                <>
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Unique Plan Code</Text>
                  <TextInput
                    placeholder="e.g. org_starter_pro"
                    placeholderTextColor="#5B6478"
                    value={code}
                    onChangeText={setCode}
                    autoCapitalize="none"
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-mono text-ink text-sm mb-3"
                  />

                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Plan Type</Text>
                  <View className="flex-row gap-2 mb-3">
                    <Pressable
                      onPress={() => {
                        setType("SINGLE_PG");
                        setMaxPgs("1");
                      }}
                      className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                        type === "SINGLE_PG" ? "bg-ink border-ink" : "bg-white border-slate/20"
                      }`}
                    >
                      <Text
                        className={`font-inter font-semibold text-xs ${
                          type === "SINGLE_PG" ? "text-parchment" : "text-ink"
                        }`}
                      >
                        Single PG
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => {
                        setType("ORGANIZATION");
                        setMaxPgs("3");
                      }}
                      className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                        type === "ORGANIZATION" ? "bg-ink border-ink" : "bg-white border-slate/20"
                      }`}
                    >
                      <Text
                        className={`font-inter font-semibold text-xs ${
                          type === "ORGANIZATION" ? "text-parchment" : "text-ink"
                        }`}
                      >
                        Organization
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : null}

              <Text className="font-inter font-semibold text-ink text-xs mb-1">Monthly Price (₹)</Text>
              <TextInput
                placeholder="499"
                placeholderTextColor="#5B6478"
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
                className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm mb-3"
              />

              <View className="flex-row gap-3 mb-3">
                {type === "ORGANIZATION" ? (
                  <View className="flex-1">
                    <Text className="font-inter font-semibold text-ink text-xs mb-1">Max PGs</Text>
                    <TextInput
                      placeholder="3"
                      placeholderTextColor="#5B6478"
                      value={maxPgs}
                      onChangeText={setMaxPgs}
                      keyboardType="numeric"
                      className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                    />
                  </View>
                ) : null}

                <View className="flex-1">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Max Members</Text>
                  <TextInput
                    placeholder="50"
                    placeholderTextColor="#5B6478"
                    value={maxMembers}
                    onChangeText={setMaxMembers}
                    keyboardType="numeric"
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                  />
                </View>
              </View>

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Max Rooms</Text>
                  <TextInput
                    placeholder="20"
                    placeholderTextColor="#5B6478"
                    value={maxRooms}
                    onChangeText={setMaxRooms}
                    keyboardType="numeric"
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                  />
                </View>

                <View className="flex-1">
                  <Text className="font-inter font-semibold text-ink text-xs mb-1">Max Managers</Text>
                  <TextInput
                    placeholder="2"
                    placeholderTextColor="#5B6478"
                    value={maxManagers}
                    onChangeText={setMaxManagers}
                    keyboardType="numeric"
                    className="bg-white rounded-xl border border-slate/20 px-3.5 py-2.5 font-inter text-ink text-sm"
                  />
                </View>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={handleSavePlan}
                className="h-12 rounded-2xl bg-ink items-center justify-center mt-2 shadow-sm"
              >
                {isSaving ? (
                  <ActivityIndicator color="#FAF7F1" />
                ) : (
                  <Text className="font-inter font-bold text-sm text-parchment">
                    {isEditing ? "Save Plan Changes" : "Create Plan"}
                  </Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
