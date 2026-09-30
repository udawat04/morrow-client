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
  getSuperAdminOrganizations,
  getSuperAdminOrganizationById,
  updateSuperAdminOrganizationStatus,
} from "../../../src/api/super-admin";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SuperAdminOrganizationsScreen() {
  const insets = useSafeAreaInsets();
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [pagination, setPagination] = useState<any>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Selected Org Details Modal
  const [selectedOrg, setSelectedOrg] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadData = useCallback(async (targetPage = 1) => {
    try {
      const res = await getSuperAdminOrganizations({
        page: targetPage,
        limit: 15,
        search: search.trim() || undefined,
        status: statusFilter,
      });
      setOrganizations(res.data);
      setPagination(res.pagination);
      setPage(targetPage);
    } catch (err) {
      console.error("Failed to load organizations:", err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadData(1);
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData(1);
  };

  const openDetails = async (orgId: string) => {
    setIsModalOpen(true);
    setLoadingDetails(true);
    try {
      const details = await getSuperAdminOrganizationById(orgId);
      setSelectedOrg(details);
    } catch {
      Alert.alert("Error", "Unable to load organization details.");
      setIsModalOpen(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const toggleStatus = async (org: any) => {
    const nextStatus = org.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    Alert.alert(
      `${nextStatus === "ACTIVE" ? "Activate" : "Suspend"} Organization`,
      `Are you sure you want to ${nextStatus.toLowerCase()} '${org.name}'? This will also ${nextStatus.toLowerCase()} all associated PGs and users.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: nextStatus === "ACTIVE" ? "Activate" : "Suspend",
          style: nextStatus === "SUSPENDED" ? "destructive" : "default",
          onPress: async () => {
            try {
              await updateSuperAdminOrganizationStatus(org.id || org._id, nextStatus);
              loadData(page);
              if (selectedOrg) {
                setSelectedOrg({ ...selectedOrg, status: nextStatus });
              }
            } catch (err: any) {
              Alert.alert("Failed", err?.response?.data?.message || "Could not update status.");
            }
          },
        },
      ],
    );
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
        {/* Title */}
        <View className="mb-5">
          <Text className="font-inter font-bold text-xs uppercase tracking-widest text-slate">
            Platform Management
          </Text>
          <Text className="font-fraunces text-3xl text-ink mt-1">Organizations</Text>
        </View>

        {/* Search Bar */}
        <View className="bg-white rounded-2xl border border-slate/20 px-4 py-2.5 flex-row items-center gap-3 mb-4 shadow-sm">
          <Ionicons name="search-outline" size={20} color="#5B6478" />
          <TextInput
            placeholder="Search by brand, owner name, email, phone..."
            placeholderTextColor="#5B6478"
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadData(1)}
            returnKeyType="search"
            className="flex-1 font-inter text-ink text-sm py-1"
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#5B6478" />
            </Pressable>
          ) : null}
        </View>

        {/* Status Filters */}
        <View className="flex-row gap-2 mb-6">
          <FilterTab
            label="All"
            active={statusFilter === undefined}
            onPress={() => setStatusFilter(undefined)}
          />
          <FilterTab
            label="Active"
            active={statusFilter === "ACTIVE"}
            onPress={() => setStatusFilter("ACTIVE")}
          />
          <FilterTab
            label="Suspended"
            active={statusFilter === "SUSPENDED"}
            onPress={() => setStatusFilter("SUSPENDED")}
          />
        </View>

        {/* Organizations List */}
        {isLoading ? (
          <View className="py-12 items-center">
            <ActivityIndicator size="large" color="#1B2A4C" />
          </View>
        ) : organizations.length === 0 ? (
          <View className="bg-white rounded-3xl p-8 border border-slate/15 items-center">
            <Ionicons name="business-outline" size={48} color="#5B6478" />
            <Text className="font-inter font-semibold text-ink text-base mt-3">No organizations found</Text>
            <Text className="font-inter text-slate text-xs text-center mt-1">
              Try adjusting your search query or filters.
            </Text>
          </View>
        ) : (
          <View className="gap-3 mb-6">
            {organizations.map((org) => (
              <Pressable
                key={org.id}
                onPress={() => openDetails(org.id)}
                className="bg-white rounded-3xl p-4 border border-slate/15 shadow-sm"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="font-inter font-bold text-base text-ink">{org.name}</Text>
                    <Text className="font-inter text-xs text-slate mt-0.5">
                      {org.ownerName} • {org.ownerPhone}
                    </Text>
                  </View>
                  <View
                    className={`px-3 py-1 rounded-full ${
                      org.status === "ACTIVE" ? "bg-forest/10" : "bg-rust/10"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        org.status === "ACTIVE" ? "text-forest" : "text-rust"
                      }`}
                    >
                      {org.status}
                    </Text>
                  </View>
                </View>

                <View className="mt-3 pt-3 border-t border-slate/10 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-4">
                    <View className="flex-row items-center gap-1.5">
                      <Ionicons name="business-outline" size={14} color="#5B6478" />
                      <Text className="font-inter text-xs font-semibold text-ink">
                        {org.pgCount} {org.pgCount === 1 ? "PG" : "PGs"}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Ionicons name="card-outline" size={14} color="#C89B3C" />
                      <Text className="font-inter text-xs text-slate">{org.plan}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#5B6478" />
                </View>
              </Pressable>
            ))}
          </View>
        )}

        {/* Pagination Bar */}
        {pagination && pagination.totalPages > 1 ? (
          <View className="flex-row items-center justify-between bg-white rounded-2xl p-3 border border-slate/15 mb-6">
            <Pressable
              disabled={!pagination.hasPreviousPage}
              onPress={() => loadData(page - 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasPreviousPage ? "bg-ink" : "bg-slate/10"
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
                  pagination.hasPreviousPage ? "text-parchment" : "text-slate"
                }`}
              >
                Previous
              </Text>
            </Pressable>

            <Text className="font-inter font-semibold text-xs text-ink">
              Page {pagination.page} of {pagination.totalPages}
            </Text>

            <Pressable
              disabled={!pagination.hasNextPage}
              onPress={() => loadData(page + 1)}
              className={`px-4 py-2 rounded-xl ${
                pagination.hasNextPage ? "bg-ink" : "bg-slate/10"
              }`}
            >
              <Text
                className={`font-inter font-semibold text-xs ${
                  pagination.hasNextPage ? "text-parchment" : "text-slate"
                }`}
              >
                Next
              </Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {/* Organization Details Modal */}
      <Modal visible={isModalOpen} animationType="slide" transparent>
        <View className="flex-1 bg-ink/50 justify-end">
          <View className="bg-parchment rounded-t-3xl max-h-[85%] p-6">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="font-fraunces text-2xl text-ink">Organization Details</Text>
              <Pressable
                onPress={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate/10 items-center justify-center"
              >
                <Ionicons name="close" size={20} color="#1B2A4C" />
              </Pressable>
            </View>

            {loadingDetails || !selectedOrg ? (
              <View className="py-12 items-center">
                <ActivityIndicator size="large" color="#1B2A4C" />
              </View>
            ) : (
              <ScrollView className="mb-6">
                {/* Org Summary Card */}
                <View className="bg-white rounded-2xl p-4 border border-slate/15 mb-4">
                  <Text className="font-inter font-bold text-lg text-ink">{selectedOrg.name}</Text>
                  <Text className="font-inter text-slate text-xs mt-1">
                    Owner: {selectedOrg.ownerName} ({selectedOrg.ownerEmail})
                  </Text>
                  <Text className="font-inter text-slate text-xs mt-0.5">Phone: {selectedOrg.ownerPhone}</Text>
                  <View className="mt-3 flex-row items-center justify-between pt-2 border-t border-slate/10">
                    <Text className="font-inter text-xs text-slate">Status:</Text>
                    <Text
                      className={`font-inter font-bold text-xs ${
                        selectedOrg.status === "ACTIVE" ? "text-forest" : "text-rust"
                      }`}
                    >
                      {selectedOrg.status}
                    </Text>
                  </View>
                </View>

                {/* Properties list */}
                <Text className="font-fraunces text-lg text-ink mb-2">Properties ({selectedOrg.pgs?.length ?? 0})</Text>
                <View className="gap-2 mb-4">
                  {selectedOrg.pgs?.map((pg: any) => (
                    <View key={pg.id} className="bg-white rounded-xl p-3 border border-slate/15 flex-row items-center justify-between">
                      <View className="flex-1 pr-2">
                        <Text className="font-inter font-semibold text-sm text-ink">{pg.name}</Text>
                        <Text className="font-inter text-slate text-xs mt-0.5" numberOfLines={1}>
                          {pg.address}
                        </Text>
                      </View>
                      <View className={`px-2 py-0.5 rounded-full ${pg.status === "ACTIVE" ? "bg-forest/10" : "bg-rust/10"}`}>
                        <Text className={`font-inter text-[10px] font-bold ${pg.status === "ACTIVE" ? "text-forest" : "text-rust"}`}>
                          {pg.status}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>

                {/* Managers */}
                <Text className="font-fraunces text-lg text-ink mb-2">Managers ({selectedOrg.managers?.length ?? 0})</Text>
                <View className="gap-2 mb-4">
                  {selectedOrg.managers?.map((mgr: any) => (
                    <View key={mgr.id} className="bg-white rounded-xl p-3 border border-slate/15 flex-row items-center justify-between">
                      <View>
                        <Text className="font-inter font-semibold text-sm text-ink">{mgr.name}</Text>
                        <Text className="font-inter text-slate text-xs">{mgr.email}</Text>
                      </View>
                      <Text className="font-inter text-xs text-gold font-semibold">{mgr.assignedCount} PGs Assigned</Text>
                    </View>
                  ))}
                </View>

                {/* Actions */}
                <Pressable
                  onPress={() => toggleStatus(selectedOrg)}
                  className={`h-12 rounded-2xl items-center justify-center mt-2 ${
                    selectedOrg.status === "ACTIVE" ? "bg-rust" : "bg-forest"
                  }`}
                >
                  <Text className="font-inter font-bold text-parchment text-sm">
                    {selectedOrg.status === "ACTIVE" ? "Suspend Organization" : "Activate Organization"}
                  </Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function FilterTab({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`px-4 py-2 rounded-xl border ${
        active ? "bg-ink border-ink" : "bg-white border-slate/20"
      }`}
    >
      <Text
        className={`font-inter font-semibold text-xs ${
          active ? "text-parchment" : "text-ink"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
