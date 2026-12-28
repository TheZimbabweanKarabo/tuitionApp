import { Redirect } from "expo-router";
import { useAuth } from "../context/AuthContext";
import { roleHome } from "../lib/role";

export default function Index() {
  const { activeAccount } = useAuth();
  return (
    <Redirect href={activeAccount ? roleHome[activeAccount.user.role] : "/login"} />
  );
}
