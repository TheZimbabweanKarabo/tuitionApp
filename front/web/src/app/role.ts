import type { DemoRole } from "@tuition/shared";

export function getRoleFromPathname(pathname: string): DemoRole {
  if (pathname.startsWith("/teacher")) return "teacher";
  if (pathname.startsWith("/admin")) return "admin";
  return "student";
}

export const roleHome: Record<DemoRole, string> = {
  student: "/student/home",
  teacher: "/teacher/home",
  admin: "/admin/instances",
};

export const roleLabel: Record<DemoRole, string> = {
  student: "Student",
  teacher: "Teacher",
  admin: "Admin",
};
