import { Redirect } from "expo-router";
import { useDemoRole } from "../context/DemoRoleContext";

export default function Index() {
  const { role } = useDemoRole();
  return <Redirect href={role === "student" ? "/student/home" : "/teacher/home"} />;
}
