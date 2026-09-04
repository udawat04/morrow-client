import { Redirect } from "expo-router";
import { useAuth } from "../src/auth/auth-context";

export default function Index() {
  const { user, selectedPgId, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (user.role === "SUPER_ADMIN") {
    return <Redirect href="/super-admin" />;
  }

  if (user.role === "ORGANIZATION_OWNER") {
    if (selectedPgId) {
      return <Redirect href="/pg-owner" />;
    }
    return <Redirect href={"/organization" as any} />;
  }

  return <Redirect href="/pg-owner" />;
}
