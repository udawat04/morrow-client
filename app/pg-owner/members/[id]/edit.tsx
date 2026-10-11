import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { FormField } from "../../../../src/components/common/FormField";
import { memberSchema } from "../../../../src/schemas/member.schemas";
import { useMember, useUpdateMember } from "../../../../src/hooks/use-members";
import { useRooms } from "../../../../src/hooks/use-rooms";
import type { LocalImage } from "../../../../src/types/auth.types";
import { getApiErrorMessage } from "../../../../src/utils/api-error";
import { LoadingState, ErrorState } from "../../../../src/components/common/ScreenState";
import { useAuth } from "../../../../src/auth/auth-context";
import { formatDateDDMMYYYY } from "../../../../src/utils/date";

export const normalizeLocalDate = (val: any): Date => {
  if (!val) return new Date();
  const d = val instanceof Date ? val : new Date(val);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
};

const formatDate = (val: any): string => {
  if (!val) return "";
  return formatDateDDMMYYYY(val);
};

export default function EditMemberScreen() {
  const { securityDepositEnabled } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useMember(id);
  const rooms = useRooms();
  const mutation = useUpdateMember();
  const [photo, setPhoto] = useState<LocalImage>();
  const [aadhaarFront, setAadhaarFront] = useState<LocalImage>();
  const [aadhaarBack, setAadhaarBack] = useState<LocalImage>();
  const [error, setError] = useState("");
  const [sameAsMobile, setSameAsMobile] = useState(false);
  const [roomModalOpen, setRoomModalOpen] = useState(false);

  // DatePicker state
  const [pickerField, setPickerField] = useState<"joiningDate" | "dateOfBirth" | null>(null);
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [includeDeposit, setIncludeDeposit] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<z.input<typeof memberSchema>, any, z.output<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      whatsappNumber: "",
      address: "",
      roomId: "",
      rentAmount: 0,
      occupationType: "OTHER",
      stayType: "MONTHS",
      stayMonths: 1,
      joiningDate: new Date(),
      monthStartDate: new Date(),
      companyName: "",
      jobType: "",
      jobAddress: "",
      collegeName: "",
      collegeAddress: "",
      degree: "",
      stayDays: undefined,
      aadhaarNumber: "",
      dateOfBirth: undefined,
      securityDepositAmount: 0,
      securityDepositStatus: "PENDING",
    },
  });

  const occupation = useWatch({ control, name: "occupationType" });
  const stayType = useWatch({ control, name: "stayType" });
  const roomId = useWatch({ control, name: "roomId" });
  const phone = useWatch({ control, name: "phone" });
  const stayMonths = useWatch({ control, name: "stayMonths" });
  const securityDepositStatus = useWatch({ control, name: "securityDepositStatus" });

  // Sync WhatsApp with Phone if checkbox is active
  useEffect(() => {
    if (sameAsMobile && phone) {
      setValue("whatsappNumber", phone);
    }
  }, [phone, sameAsMobile, setValue]);

  useEffect(() => {
    if (q.data) {
      const m = q.data;
      setValue("name", m.name);
      setValue("email", m.email ?? "");
      setValue("phone", m.phone);
      setValue("whatsappNumber", m.whatsappNumber);
      setValue("address", m.address);
      const rId =
        typeof m.roomId === "object" && m.roomId !== null && "_id" in m.roomId
          ? (m.roomId as any)._id
          : m.roomId;
      setValue("roomId", rId);
      setValue("rentAmount", m.rentAmount);
      setValue("aadhaarNumber", m.aadhaarNumber ?? "");
      setValue("dateOfBirth", m.dateOfBirth ? normalizeLocalDate(m.dateOfBirth) : undefined);
      setValue("occupationType", m.occupationType);
      setValue("stayType", m.stayType);
      setValue("stayDays", m.stayDays);
      setValue("stayMonths", m.stayMonths === 1 || m.stayMonths === 2 ? m.stayMonths : undefined);
      setValue("joiningDate", normalizeLocalDate(m.joiningDate));
      setValue("monthStartDate", normalizeLocalDate(m.monthStartDate));
      setValue("companyName", m.jobDetails?.companyName);
      setValue("jobType", m.jobDetails?.jobType);
      setValue("jobAddress", m.jobDetails?.address);
      setValue("collegeName", m.collegeDetails?.collegeName);
      setValue("collegeAddress", m.collegeDetails?.address);
      setValue("degree", m.collegeDetails?.degree);
      setValue("securityDepositAmount", m.securityDepositAmount ?? 0);
      setValue("securityDepositStatus", m.securityDepositStatus ?? "PENDING");
      
      // Auto-enable checkbox if phone and whatsappNumber match
      if (m.phone && m.phone === m.whatsappNumber) {
        setTimeout(() => {
          setSameAsMobile(true);
        }, 0);
      }
    }
  }, [q.data, setValue]);

  async function pick(setter: (image: LocalImage) => void) {
    Alert.alert(
      "Upload Image",
      "Choose a method to upload the photo",
      [
        {
          text: "Camera (Capture)",
          onPress: async () => {
            const p = await ImagePicker.requestCameraPermissionsAsync();
            if (!p.granted) {
              Alert.alert("Permission required", "Allow camera access to capture photos.");
              return;
            }
            const r = await ImagePicker.launchCameraAsync({
              allowsEditing: true,
              quality: 0.8,
            });
            if (r.canceled || !r.assets[0]) return;
            const a = r.assets[0];
            setter({
              uri: a.uri,
              name: a.fileName ?? `image-${Date.now()}.jpg`,
              type: a.mimeType ?? "image/jpeg",
            });
          },
        },
        {
          text: "Gallery (Choose)",
          onPress: async () => {
            const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!p.granted) {
              Alert.alert("Permission required", "Allow gallery access to choose photos.");
              return;
            }
            const r = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              allowsEditing: true,
              quality: 0.8,
            });
            if (r.canceled || !r.assets[0]) return;
            const a = r.assets[0];
            setter({
              uri: a.uri,
              name: a.fileName ?? `image-${Date.now()}.jpg`,
              type: a.mimeType ?? "image/jpeg",
            });
          },
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  }

  if (q.isPending) return <LoadingState label="Loading details…" />;
  if (q.isError || !q.data) return <ErrorState message="Member not found." />;
  const m = q.data;

  const submit = handleSubmit(async (v) => {
    setError("");
    try {
      await mutation.mutateAsync({
        id,
        input: {
          name: v.name,
          email: v.email || undefined,
          phone: v.phone,
          whatsappNumber: v.whatsappNumber,
          address: v.address,
          roomId: v.roomId,
          rentAmount: v.rentAmount,
          dateOfBirth: v.dateOfBirth ? normalizeLocalDate(v.dateOfBirth) : undefined,
          aadhaarNumber: v.aadhaarNumber,
          occupationType: v.occupationType,
          jobDetails: v.occupationType === "JOB" ? {
            companyName: v.companyName,
            jobType: v.jobType,
            address: v.jobAddress,
          } : undefined,
          collegeDetails: v.occupationType === "COLLEGE" ? {
            collegeName: v.collegeName,
            address: v.collegeAddress,
            degree: v.degree,
          } : undefined,
          stayType: v.stayType,
          stayDays: v.stayDays,
          stayMonths: v.stayMonths,
          joiningDate: normalizeLocalDate(v.joiningDate),
          monthStartDate: normalizeLocalDate(v.joiningDate),
          photo,
          aadhaarCardFrontPhoto: aadhaarFront,
          aadhaarCardBackPhoto: aadhaarBack,
        },
      });
      router.back();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update member."));
    }
  });

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <View className="flex-1 bg-bone">
        <ScrollView contentContainerClassName="p-5 pb-24" keyboardShouldPersistTaps="handled">
        {/* Page Header */}
        <View className="mb-6 mt-4">
          <Text className="font-fraunces font-bold text-3xl text-ink-dark">
            Edit {m.name}
          </Text>
          <Text className="font-inter text-xs text-ink-soft mt-1">
            Update member profile details
          </Text>
        </View>

        {/* STEP 1: PERSONAL DETAILS */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-5 shadow-sm">
          <Text className="font-inter font-bold text-[10px] tracking-wider text-[#8A8776] uppercase mb-4">
            Step 1: Personal Details
          </Text>

          {/* Profile Photo Dotted Circle */}
          <View className="items-center mb-6">
            <Text className="font-inter font-bold text-ink-dark text-xs mb-2">
              Profile Photo
            </Text>
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => pick(setPhoto)}
              activeOpacity={0.7}
              className="w-24 h-24 rounded-full border border-dashed border-line bg-bone items-center justify-center overflow-hidden"
            >
              {photo ? (
                <Image source={{ uri: photo.uri }} className="w-full h-full" />
              ) : m.photo ? (
                <Image source={{ uri: m.photo }} className="w-full h-full" />
              ) : (
                <Ionicons name="camera-outline" size={24} color="#8A8776" />
              )}
            </TouchableOpacity>
          </View>

          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <FormField
                label="Full Name *"
                placeholder="Enter full name"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.name?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <FormField
                label="Email Address"
                placeholder="Enter email"
                value={field.value}
                onChangeText={field.onChange}
                autoCapitalize="none"
                keyboardType="email-address"
                error={errors.email?.message as string}
              />
            )}
          />

          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <FormField
                label="Mobile Number *"
                placeholder="Enter mobile number"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="phone-pad"
                error={errors.phone?.message}
              />
            )}
          />

          {/* WhatsApp sync row */}
          <View className="flex-row justify-between items-center mb-2 mt-1">
            <Text className="font-inter font-bold text-ink-dark text-xs ml-0.5">
              WhatsApp Number *
            </Text>
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => {
                const next = !sameAsMobile;
                setSameAsMobile(next);
                if (next) {
                  setValue("whatsappNumber", phone);
                }
              }}
              activeOpacity={0.7}
              className="flex-row items-center gap-1.5"
            >
              <Ionicons
                name={sameAsMobile ? "checkbox" : "square-outline"}
                size={16}
                color={sameAsMobile ? "#2F7A4D" : "#8A8776"}
              />
              <Text className="font-inter text-[11.5px] text-ink-soft font-semibold">
                Same as mobile
              </Text>
            </TouchableOpacity>
          </View>
          <Controller
            control={control}
            name="whatsappNumber"
            render={({ field }) => (
              <FormField
                label=""
                placeholder="Enter WhatsApp number"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="phone-pad"
                editable={!sameAsMobile}
                error={errors.whatsappNumber?.message}
              />
            )}
          />

          {/* Date of birth selector */}
          <Controller
            control={control}
            name="dateOfBirth"
            render={({ field }) => (
              <View className="mb-4">
                <Text className="font-inter font-bold text-ink-dark text-[11px] uppercase tracking-wider mb-2 ml-0.5">
                  Date of Birth - Optional
                </Text>
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => {
                    setTempDate(field.value ? normalizeLocalDate(field.value) : new Date(2000, 0, 1, 12, 0, 0));
                    setPickerField("dateOfBirth");
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center justify-between h-12 rounded-[12px] border border-line bg-bone px-4"
                >
                  <Text className={`font-inter text-sm ${field.value ? "text-ink-dark font-medium" : "text-[#8A8776]"}`}>
                    {field.value ? formatDate(field.value) : "Select date of birth"}
                  </Text>
                  <Ionicons name="calendar-outline" size={16} color="#8A8776" />
                </TouchableOpacity>
                {errors.dateOfBirth?.message ? (
                  <Text className="font-inter text-xs text-rose font-semibold mt-1 ml-0.5">
                    {errors.dateOfBirth.message}
                  </Text>
                ) : null}
              </View>
            )}
          />

          <Controller
            control={control}
            name="address"
            render={({ field }) => (
              <FormField
                label="Permanent Address *"
                placeholder="Enter permanent address"
                value={field.value}
                onChangeText={field.onChange}
                multiline
                error={errors.address?.message}
              />
            )}
          />

          <Controller
            control={control}
            name="aadhaarNumber"
            render={({ field }) => (
              <FormField
                label="Aadhaar Card Number (Optional)"
                placeholder="e.g. 1234 5678 9012"
                value={field.value}
                onChangeText={field.onChange}
                keyboardType="number-pad"
                error={errors.aadhaarNumber?.message}
              />
            )}
          />
        </View>

        {/* STEP 2: OCCUPATION */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-5 shadow-sm">
          <Text className="font-inter font-bold text-[10px] tracking-wider text-[#8A8776] uppercase mb-4">
            Step 2: Occupation
          </Text>

          {/* Segmented control for Job/College/Other */}
          <View className="mb-4">
            <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
              Occupation Type
            </Text>
            <View className="flex-row bg-bone border border-line rounded-xl p-1">
              {["JOB", "COLLEGE", "OTHER"].map((type) => {
                const isSelected = occupation === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => setValue("occupationType", type as any, { shouldValidate: true })}
                    className={`flex-1 py-2.5 rounded-lg items-center ${
                      isSelected ? "bg-ink-dark" : "bg-transparent"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        isSelected ? "text-white" : "text-ink-soft"
                      }`}
                    >
                      {type === "JOB" ? "Job" : type === "COLLEGE" ? "College" : "Other"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {occupation === "JOB" ? (
            <View className="mt-2">
              <Controller
                control={control}
                name="companyName"
                render={({ field }) => (
                  <FormField
                    label="Company Name *"
                    placeholder="Employer name"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.companyName?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="jobType"
                render={({ field }) => (
                  <FormField
                    label="Designation *"
                    placeholder="Designation Designator"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.jobType?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="jobAddress"
                render={({ field }) => (
                  <FormField
                    label="Office Address *"
                    placeholder="Office address"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.jobAddress?.message}
                  />
                )}
              />
            </View>
          ) : null}

          {occupation === "COLLEGE" ? (
            <View className="mt-2">
              <Controller
                control={control}
                name="collegeName"
                render={({ field }) => (
                  <FormField
                    label="College Name *"
                    placeholder="College name"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.collegeName?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="degree"
                render={({ field }) => (
                  <FormField
                    label="Degree / Course *"
                    placeholder="Degree or course"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.degree?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name="collegeAddress"
                render={({ field }) => (
                  <FormField
                    label="College Address *"
                    placeholder="College campus address"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.collegeAddress?.message}
                  />
                )}
              />
            </View>
          ) : null}
        </View>

        {/* STEP 3: STAY & DOCUMENTS */}
        <View className="bg-white rounded-[20px] border border-line p-5 mb-5 shadow-sm">
          <Text className="font-inter font-bold text-[10px] tracking-wider text-[#8A8776] uppercase mb-4">
            Step 3: Stay & Documents
          </Text>

          {/* Room selection block */}
          <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
            Room Assignment *
          </Text>
          <View className="mb-4">
            <TouchableOpacity
              delayPressIn={0}
              onPress={() => setRoomModalOpen(true)}
              activeOpacity={0.7}
              className="flex-row items-center justify-between h-12 rounded-xl border border-line bg-bone px-4"
            >
              <View className="flex-row items-center gap-2 flex-1">
                <Ionicons
                  name="bed-outline"
                  size={16}
                  color={roomId ? "#A9782E" : "#8A8776"}
                />
                <Text
                  className={`font-inter font-semibold text-xs flex-1 ${
                    roomId ? "text-ink-dark" : "text-[#8A8776]"
                  }`}
                  numberOfLines={1}
                >
                  {(() => {
                    const selectedRoomObj = (rooms.data ?? []).find(r => r._id === roomId);
                    return selectedRoomObj
                      ? `Room ${selectedRoomObj.roomNumber} (Floor ${selectedRoomObj.floor}) · ${selectedRoomObj.occupiedBeds}/${selectedRoomObj.capacity} filled`
                      : "Select a room";
                  })()}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={14} color="#14182A" />
            </TouchableOpacity>
          </View>
          {errors.roomId?.message ? (
            <Text className="font-inter text-xs text-rose font-semibold mb-3 ml-0.5">
              {errors.roomId.message}
            </Text>
          ) : null}

          <Controller
            control={control}
            name="rentAmount"
            render={({ field }) => (
              <FormField
                label="Monthly Rent Amount (₹) *"
                placeholder="e.g. 8000"
                value={String(field.value || "")}
                onChangeText={field.onChange}
                keyboardType="numeric"
                error={errors.rentAmount?.message}
              />
            )}
          />

          {(securityDepositEnabled || includeDeposit || (q.data?.securityDepositAmount !== undefined && q.data.securityDepositAmount > 0)) ? (
            <View className="mb-4 bg-bone/60 p-4 rounded-xl border border-line">
              <View className="flex-row items-center justify-between mb-2.5">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="shield-checkmark-outline" size={16} color="#A9782E" />
                  <Text className="font-inter font-bold text-ink-dark text-xs uppercase tracking-wider">
                    Security Deposit (One-time)
                  </Text>
                </View>
                {!securityDepositEnabled && (
                  <Pressable
                    onPress={() => {
                      setIncludeDeposit(false);
                      setValue("securityDepositAmount", 0);
                    }}
                    className="p-1 active:opacity-70"
                  >
                    <Ionicons name="close-circle-outline" size={16} color="#64748B" />
                  </Pressable>
                )}
              </View>
              <Controller
                control={control}
                name="securityDepositAmount"
                render={({ field }) => (
                  <FormField
                    label="Security Deposit Amount (₹)"
                    placeholder="e.g. 5000"
                    value={field.value !== undefined && field.value !== null && field.value !== 0 ? String(field.value) : ""}
                    onChangeText={(val) => field.onChange(val ? Number(val) : 0)}
                    keyboardType="numeric"
                    error={errors.securityDepositAmount?.message}
                  />
                )}
              />
              <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
                Deposit Status
              </Text>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => setValue("securityDepositStatus", "PENDING", { shouldValidate: true })}
                  className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                    securityDepositStatus === "PENDING"
                      ? "bg-[#DC2626] border-[#DC2626]"
                      : "bg-white border-line"
                  }`}
                >
                  <Text
                    className={`font-inter text-xs font-bold ${
                      securityDepositStatus === "PENDING" ? "text-white" : "text-ink-dark"
                    }`}
                  >
                    Due (Pending)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setValue("securityDepositStatus", "PAID", { shouldValidate: true })}
                  className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                    securityDepositStatus === "PAID"
                      ? "bg-[#3F6B52] border-[#3F6B52]"
                      : "bg-white border-line"
                  }`}
                >
                  <Text
                    className={`font-inter text-xs font-bold ${
                      securityDepositStatus === "PAID" ? "text-white" : "text-ink-dark"
                    }`}
                  >
                    Paid
                  </Text>
                </Pressable>
              </View>
              <Text className="font-inter text-[11px] text-ink-soft mt-1.5 ml-0.5">
                Security deposit is a one-time payment collected at joining.
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={() => setIncludeDeposit(true)}
              className="mb-4 py-2.5 px-3.5 rounded-xl border border-dashed border-line bg-bone/30 flex-row items-center justify-center gap-1.5 active:opacity-75"
            >
              <Ionicons name="shield-checkmark-outline" size={15} color="#A9782E" />
              <Text className="font-inter font-semibold text-xs text-ink-dark">
                + Add Security Deposit
              </Text>
            </Pressable>
          )}

          {/* Joining date selector */}
          <Controller
            control={control}
            name="joiningDate"
            render={({ field }) => (
              <View className="mb-4">
                <Text className="font-inter font-bold text-ink-dark text-[11px] uppercase tracking-wider mb-2 ml-0.5">
                  Joining Date *
                </Text>
                <TouchableOpacity
                  delayPressIn={0}
                  onPress={() => {
                    setTempDate(field.value ? normalizeLocalDate(field.value) : normalizeLocalDate(new Date()));
                    setPickerField("joiningDate");
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center justify-between h-12 rounded-[12px] border border-line bg-bone px-4"
                >
                  <Text className={`font-inter text-sm ${field.value ? "text-ink-dark font-medium" : "text-[#8A8776]"}`}>
                    {field.value ? formatDate(field.value) : "Select joining date"}
                  </Text>
                  <Ionicons name="calendar-outline" size={16} color="#8A8776" />
                </TouchableOpacity>
                {errors.joiningDate?.message ? (
                  <Text className="font-inter text-xs text-rose font-semibold mt-1 ml-0.5">
                    {errors.joiningDate.message}
                  </Text>
                ) : (
                  <Text className="font-inter text-[10px] text-ink-soft mt-1 ml-0.5">
                    Selectable within 6 months from current month
                  </Text>
                )}
              </View>
            )}
          />

          {/* Stay duration selectors */}
          <View className="mb-4">
            <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
              Stay Duration Type
            </Text>
            <View className="flex-row bg-bone border border-line rounded-xl p-1">
              {["MONTHS", "DAYS", "UNTIL_CHECKOUT"].map((type) => {
                const isSelected = stayType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => setValue("stayType", type as any, { shouldValidate: true })}
                    className={`flex-1 py-2.5 rounded-lg items-center ${
                      isSelected ? "bg-ink-dark" : "bg-transparent"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-[10px] ${
                        isSelected ? "text-white" : "text-ink-soft"
                      }`}
                    >
                      {type === "MONTHS" ? "Months" : type === "DAYS" ? "Days" : "Until Checkout"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {stayType === "DAYS" ? (
            <Controller
              control={control}
              name="stayDays"
              render={({ field }) => (
                <FormField
                  label="Stay Days *"
                  placeholder="30"
                  value={String(field.value || "")}
                  onChangeText={field.onChange}
                  keyboardType="number-pad"
                  error={errors.stayDays?.message}
                />
              )}
            />
          ) : null}

          {stayType === "MONTHS" ? (
            <View className="mb-4">
              <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
                Stay Months *
              </Text>
              <View className="flex-row gap-2">
                {[1, 2].map((mVal) => (
                  <Pressable
                    key={mVal}
                    onPress={() => setValue("stayMonths", mVal as any, { shouldValidate: true })}
                    className={`px-4 py-2.5 rounded-xl border ${
                      stayMonths === mVal
                        ? "bg-brass-soft border-brass"
                        : "bg-white border-line"
                    }`}
                  >
                    <Text
                      className={`font-inter font-bold text-xs ${
                        stayMonths === mVal ? "text-brass" : "text-ink-soft"
                      }`}
                    >
                      {mVal} Month{mVal > 1 ? "s" : ""}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {errors.stayMonths?.message ? (
                <Text className="font-inter text-xs text-rose font-semibold mt-1 ml-0.5">
                  {errors.stayMonths.message}
                </Text>
              ) : null}
            </View>
          ) : null}

          {/* Aadhaar card dotted upload boxes */}
          <Text className="font-inter font-bold text-ink-dark text-xs mb-2 ml-0.5">
            Upload Aadhaar Card (Front & Back) *
          </Text>
          <View className="flex-row gap-3 mb-2">
            <View className="flex-1">
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => pick(setAadhaarFront)}
                activeOpacity={0.7}
                className="w-full h-32 rounded-xl border border-dashed border-line bg-bone items-center justify-center overflow-hidden"
              >
                {aadhaarFront ? (
                  <Image source={{ uri: aadhaarFront.uri }} className="w-full h-full" resizeMode="contain" />
                ) : m.aadhaarCardFrontPhoto ? (
                  <Image source={{ uri: m.aadhaarCardFrontPhoto }} className="w-full h-full" resizeMode="contain" />
                ) : m.aadhaarCardPhoto ? (
                  <Image source={{ uri: m.aadhaarCardPhoto }} className="w-full h-full" resizeMode="contain" />
                ) : (
                  <View className="items-center justify-center p-2">
                    <Ionicons name="cloud-upload-outline" size={24} color="#8A8776" />
                    <Text className="font-inter text-ink-soft text-[10px] mt-1 text-center font-bold">
                      Front Side
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View className="flex-1">
              <TouchableOpacity
                delayPressIn={0}
                onPress={() => pick(setAadhaarBack)}
                activeOpacity={0.7}
                className="w-full h-32 rounded-xl border border-dashed border-line bg-bone items-center justify-center overflow-hidden"
              >
                {aadhaarBack ? (
                  <Image source={{ uri: aadhaarBack.uri }} className="w-full h-full" resizeMode="contain" />
                ) : m.aadhaarCardBackPhoto ? (
                  <Image source={{ uri: m.aadhaarCardBackPhoto }} className="w-full h-full" resizeMode="contain" />
                ) : (
                  <View className="items-center justify-center p-2">
                    <Ionicons name="cloud-upload-outline" size={24} color="#8A8776" />
                    <Text className="font-inter text-ink-soft text-[10px] mt-1 text-center font-bold">
                      Back Side
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {error ? <Text className="font-inter text-rose font-semibold mb-4 ml-0.5">{error}</Text> : null}
        
        {/* Actions Button Group */}
        <View className="flex-row gap-4 mb-8">
          <TouchableOpacity
            delayPressIn={0}
            onPress={() => router.back()}
            activeOpacity={0.7}
            className="flex-1 h-14 rounded-xl items-center justify-center border border-line bg-transparent"
          >
            <Text className="font-inter font-bold text-ink-soft">Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={submit}
            disabled={isSubmitting || mutation.isPending || rooms.isPending}
            activeOpacity={0.8}
            className="flex-1 h-14 rounded-xl bg-brass items-center justify-center flex-row gap-2 active:opacity-90 shadow-sm"
          >
            {(isSubmitting || mutation.isPending) && <ActivityIndicator size="small" color="#fff" />}
            <Text className="text-white font-inter font-bold text-sm">Save Changes</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Select Room Picker Modal */}
      <Modal
        visible={roomModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setRoomModalOpen(false)}
      >
        <Pressable
          className="flex-1 bg-black/40 items-center justify-center p-6"
          onPress={() => setRoomModalOpen(false)}
        >
          <View className="bg-white border border-line rounded-[24px] p-5 w-full max-w-sm shadow-xl max-h-[70%]">
            <Text className="font-fraunces font-bold text-base text-ink-dark mb-3.5">
              Select Room Assignment
            </Text>
            <ScrollView className="mb-2">
              {(rooms.data ?? []).map((room) => {
                const isFull = room.availableBeds === 0;
                const isSelected = roomId === room._id;
                const statusText = isFull
                  ? "Full"
                  : room.occupiedBeds === 0
                    ? "Vacant"
                    : `${room.occupiedBeds}/${room.capacity} filled`;

                return (
                  <TouchableOpacity
                    key={room._id}
                    disabled={isFull && !isSelected}
                    onPress={() => {
                      setValue("roomId", room._id, { shouldValidate: true });
                      if (room.defaultRent !== undefined && room.defaultRent !== null && Number(room.defaultRent) > 0) {
                        setValue("rentAmount", Number(room.defaultRent), { shouldValidate: true });
                      }
                      setRoomModalOpen(false);
                    }}
                    activeOpacity={0.6}
                    className={`py-3 px-4 rounded-xl mb-1.5 flex-row justify-between items-center ${
                      isSelected
                        ? "bg-brass-soft/40 border-brass"
                        : isFull
                          ? "bg-[#E6E3DC]/40 opacity-40"
                          : "active:bg-bone"
                    }`}
                  >
                    <View className="flex-row items-center gap-2.5">
                      <Ionicons
                        name="bed-outline"
                        size={15}
                        color={isSelected ? "#A9782E" : isFull ? "#8A8776" : "#14182A"}
                      />
                      <Text
                        className={`font-inter text-xs ${
                          isSelected
                            ? "font-bold text-brass"
                            : "font-semibold text-ink-dark"
                        }`}
                      >
                        Room {room.roomNumber} (Floor {room.floor})
                      </Text>
                    </View>
                    <Text
                      className={`font-inter text-[10px] font-bold uppercase tracking-wider ${
                        isSelected
                          ? "text-brass"
                          : isFull
                            ? "text-[#8A8776]"
                            : "text-sage"
                      }`}
                    >
                      {statusText}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setRoomModalOpen(false)}
              className="mt-2 bg-ink-dark py-3.5 rounded-xl active:opacity-90"
            >
              <Text className="font-inter font-bold text-center text-white text-xs">
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Date Picker Overlay (Modal on iOS, Native Dialog on Android) */}
      {pickerField && (
        Platform.OS === "ios" ? (
          <Modal
            visible={true}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setPickerField(null)}
          >
            <Pressable className="flex-1 bg-black/40 justify-end" onPress={() => setPickerField(null)}>
              <View className="bg-white border-t border-line rounded-t-3xl p-5 pb-8">
                <View className="flex-row justify-between items-center mb-4">
                  <TouchableOpacity onPress={() => setPickerField(null)}>
                    <Text className="font-inter font-bold text-ink-soft text-sm">Cancel</Text>
                  </TouchableOpacity>
                  <Text className="font-fraunces font-bold text-ink-dark text-sm">Select Date</Text>
                  <TouchableOpacity
                    onPress={() => {
                      if (pickerField) {
                        setValue(pickerField, normalizeLocalDate(tempDate), { shouldValidate: true });
                      }
                      setPickerField(null);
                    }}
                  >
                    <Text className="font-inter font-bold text-brass text-sm">Done</Text>
                  </TouchableOpacity>
                </View>
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="spinner"
                  minimumDate={
                    pickerField === "joiningDate"
                      ? new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1, 0, 0, 0)
                      : new Date(1920, 0, 1)
                  }
                  maximumDate={
                    pickerField === "joiningDate"
                      ? new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate(), 23, 59, 59)
                      : new Date()
                  }
                  onValueChange={(_, selectedDate) => {
                    if (selectedDate) setTempDate(normalizeLocalDate(selectedDate));
                  }}
                />
              </View>
            </Pressable>
          </Modal>
        ) : (
          <DateTimePicker
            value={tempDate}
            mode="date"
            display="default"
            minimumDate={
              pickerField === "joiningDate"
                ? new Date(new Date().getFullYear(), new Date().getMonth() - 6, 1, 0, 0, 0)
                : new Date(1920, 0, 1)
            }
            maximumDate={
              pickerField === "joiningDate"
                ? new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate(), 23, 59, 59)
                : new Date()
            }
            onValueChange={(_, selectedDate) => {
              setPickerField(null);
              if (selectedDate && pickerField) {
                setValue(pickerField, normalizeLocalDate(selectedDate), { shouldValidate: true });
              }
            }}
            onDismiss={() => setPickerField(null)}
          />
        )
      )}
    </View>
    </KeyboardAvoidingView>
  );
}
