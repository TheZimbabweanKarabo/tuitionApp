export function param(value: string | string[] | undefined, name = "param"): string {
  if (Array.isArray(value)) return value[0] ?? "";
  const v = value ?? "";
  return v;
}
