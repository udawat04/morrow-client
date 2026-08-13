import { Redirect } from "expo-router";

import { useAuth } from "../src/auth/auth-context";

export default function Index() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role === "SUPER_ADMIN") {
    return <Redirect href="/super-admin" />;
  }

  return <Redirect href="/pg-owner" />;
}
