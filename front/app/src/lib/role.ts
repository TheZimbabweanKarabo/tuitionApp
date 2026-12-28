import type { AccountRole } from "@tuition/shared";
import type { Href } from "expo-router";

export const roleHome: Record<AccountRole, Href> = {
  student: "/student/home",
  teacher: "/teacher/home",
  admin: "/admin",
};

export const roleLabels: Record<AccountRole, string> = {
  student: "Student",
  teacher: "Teacher",
  admin: "Admin",
};
