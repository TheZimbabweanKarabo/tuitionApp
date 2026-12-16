import type { DemoRole } from "@tuition/shared";

export function getRoleFromPathname(pathname: string): DemoRole {
  if (pathname.startsWith("/teacher")) return "teacher";
  if (pathname.startsWith("/admin")) return "admin";
  return "student";
}
