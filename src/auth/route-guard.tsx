import { router } from "expo-router";
import { PropsWithChildren, useEffect } from "react";
import { useAuth } from "./auth-context";

interface ProtectedRouteProps extends PropsWithChildren {
  allowedRoles?: Array<"PG_OWNER" | "SUPER_ADMIN">;
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace("/login");
      } else if (allowedRoles && !allowedRoles.includes(user.role)) {
        if (user.role === "SUPER_ADMIN") {
          router.replace("/super-admin");
        } else {
          router.replace("/pg-owner");
        }
      }
    }
  }, [user, isLoading, allowedRoles]);

  if (isLoading || !user || (allowedRoles && !allowedRoles.includes(user.role))) {
    return null;
  }

  return <>{children}</>;
}
