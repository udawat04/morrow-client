import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View, TouchableOpacity, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

type ToastType = "success" | "error" | "info";

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface ToastConfirmOptions {
  message: string;
  title?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ToastContextType {
  show: (message: string, type?: ToastType) => void;
  confirm: (options: ToastConfirmOptions) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ToastConfirmOptions | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(-100));

  const [confirmFadeAnim] = useState(() => new Animated.Value(0));
  const [confirmSlideAnim] = useState(() => new Animated.Value(-120));

  const insets = useSafeAreaInsets();
  const timerRef = useRef<any>(null);

  const show = (message: string, type: ToastType = "success") => {
    if (timerRef.current) clearTimeout(timerRef.current);

    setToast({
      id: Math.random().toString(),
      message,
      type,
    });
  };

  const confirm = (options: ToastConfirmOptions) => {
    setConfirmDialog(options);
    setIsConfirming(false);
  };

  const hideToast = React.useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [fadeAnim, slideAnim]);

  const hideConfirm = React.useCallback(() => {
    Animated.parallel([
      Animated.timing(confirmFadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(confirmSlideAnim, {
        toValue: -120,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setConfirmDialog(null);
      setIsConfirming(false);
    });
  }, [confirmFadeAnim, confirmSlideAnim]);

  // Standard toast animation
  useEffect(() => {
    if (toast) {
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      timerRef.current = setTimeout(() => {
        hideToast();
      }, 3500);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast, fadeAnim, slideAnim, hideToast]);

  // Confirm toast animation
  useEffect(() => {
    if (confirmDialog) {
      confirmFadeAnim.setValue(0);
      confirmSlideAnim.setValue(-120);

      Animated.parallel([
        Animated.timing(confirmFadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(confirmSlideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [confirmDialog, confirmFadeAnim, confirmSlideAnim]);

  const handleConfirmAction = async () => {
    if (!confirmDialog) return;
    setIsConfirming(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      hideConfirm();
    }
  };

  const handleCancelAction = () => {
    if (confirmDialog?.onCancel) {
      confirmDialog.onCancel();
    }
    hideConfirm();
  };

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case "success":
        return {
          bg: "#ECFDF5",
          border: "#059669",
          icon: "checkmark-circle",
          iconColor: "#059669",
        };
      case "error":
        return {
          bg: "#FEF2F2",
          border: "#DC2626",
          icon: "alert-circle",
          iconColor: "#DC2626",
        };
      case "info":
      default:
        return {
          bg: "#EFF6FF",
          border: "#2563EB",
          icon: "information-circle",
          iconColor: "#2563EB",
        };
    }
  };

  const currentStyles = toast ? getToastStyles(toast.type) : null;

  return (
    <ToastContext.Provider value={{ show, confirm }}>
      {children}

      {/* Confirmation Toast Dialog */}
      {confirmDialog && (
        <Animated.View
          style={[
            styles.confirmWrapper,
            {
              top: Math.max(insets.top + 8, 16),
              opacity: confirmFadeAnim,
              transform: [{ translateY: confirmSlideAnim }],
            },
          ]}
        >
          <View style={styles.confirmCard}>
            <View style={styles.confirmTopRow}>
              <View style={styles.confirmIconContainer}>
                <Ionicons name="sparkles" size={18} color="#2563EB" />
              </View>
              <View style={styles.confirmHeaderTexts}>
                <Text style={styles.confirmTitle}>
                  {confirmDialog.title || "Confirm Plan Upgrade"}
                </Text>
                <Text style={styles.confirmMessage}>{confirmDialog.message}</Text>
              </View>
              <TouchableOpacity
                onPress={handleCancelAction}
                activeOpacity={0.7}
                style={styles.confirmCloseBtn}
              >
                <Ionicons name="close" size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.confirmButtonsRow}>
              <TouchableOpacity
                onPress={handleCancelAction}
                activeOpacity={0.75}
                disabled={isConfirming}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>
                  {confirmDialog.cancelText || "Cancel"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleConfirmAction}
                activeOpacity={0.85}
                disabled={isConfirming}
                style={styles.sureBtn}
              >
                {isConfirming ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-sharp" size={15} color="#FFFFFF" />
                    <Text style={styles.sureBtnText}>
                      {confirmDialog.confirmText || "Sure"}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </Animated.View>
      )}

      {/* Standard Notification Toast */}
      {toast && currentStyles && !confirmDialog && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              top: Math.max(insets.top + 8, 16),
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={hideToast}
            style={[
              styles.toastContent,
              {
                backgroundColor: currentStyles.bg,
                borderColor: currentStyles.border,
              },
            ]}
          >
            <Ionicons name={currentStyles.icon as any} size={20} color={currentStyles.iconColor} />
            <Text style={styles.toastText}>{toast.message}</Text>
            <Ionicons name="close-outline" size={16} color="#64748B" style={styles.closeIcon} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 99999,
    alignItems: "center",
  },
  toastContent: {
    width: "100%",
    maxWidth: 480,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  toastText: {
    flex: 1,
    fontFamily: "Inter-SemiBold",
    fontSize: 12.5,
    fontWeight: "600",
    color: "#0F172A",
    marginLeft: 10,
    marginRight: 6,
  },
  closeIcon: {
    marginLeft: 6,
  },

  /* Confirm Toast Styles */
  confirmWrapper: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 100000,
    alignItems: "center",
  },
  confirmCard: {
    width: "100%",
    maxWidth: 480,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#2563EB",
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  confirmTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  confirmIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  confirmHeaderTexts: {
    flex: 1,
  },
  confirmTitle: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 14,
    color: "#0F172A",
  },
  confirmMessage: {
    fontFamily: "Inter-Regular",
    fontSize: 12,
    color: "#475569",
    marginTop: 3,
    lineHeight: 17,
  },
  confirmCloseBtn: {
    padding: 4,
  },
  confirmButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
  },
  cancelBtnText: {
    fontFamily: "Inter-SemiBold",
    fontWeight: "600",
    fontSize: 12,
    color: "#64748B",
  },
  sureBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#2563EB",
    shadowColor: "#2563EB",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  sureBtnText: {
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    fontSize: 12.5,
    color: "#FFFFFF",
  },
});
