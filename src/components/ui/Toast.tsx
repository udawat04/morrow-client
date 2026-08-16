import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View, Dimensions, Platform, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

type ToastType = "success" | "error" | "info";

interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  show: (message: string, type?: ToastType) => void;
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
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [slideAnim] = useState(() => new Animated.Value(-100));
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

  const hide = React.useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setToast(null);
    });
  }, [fadeAnim, slideAnim]);

  useEffect(() => {
    if (toast) {
      // Reset position
      fadeAnim.setValue(0);
      slideAnim.setValue(-100);

      // Slide In
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto Hide Timer
      timerRef.current = setTimeout(() => {
        hide();
      }, 3500);
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast, fadeAnim, slideAnim, hide]);

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case "success":
        return {
          bg: "#E2F2E7",
          border: "#2F7A4D",
          icon: "checkmark-circle",
          iconColor: "#2F7A4D",
        };
      case "error":
        return {
          bg: "#F3E2DF",
          border: "#A8483F",
          icon: "alert-circle",
          iconColor: "#A8483F",
        };
      case "info":
      default:
        return {
          bg: "#F5EAD3",
          border: "#B8863A",
          icon: "information-circle",
          iconColor: "#B8863A",
        };
    }
  };

  const currentStyles = toast ? getToastStyles(toast.type) : null;

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && currentStyles && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              top: Math.max(insets.top, 10),
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={hide}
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
            <Ionicons name="close-outline" size={16} color="#8A8776" style={styles.closeIcon} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  toastContainer: {
    position: "absolute",
    left: 20,
    right: 20,
    zIndex: 9999,
    alignItems: "center",
  },
  toastContent: {
    width: "100%",
    maxWidth: 450,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    shadowColor: "#14182A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  toastText: {
    flex: 1,
    fontFamily: "System",
    fontSize: 12.5,
    fontWeight: "600",
    color: "#14182A",
    marginLeft: 10,
    marginRight: 6,
  },
  closeIcon: {
    marginLeft: 6,
  },
});
