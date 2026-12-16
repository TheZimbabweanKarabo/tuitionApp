import {
  BookOpen,
  Brain,
  Calculator,
  Code2,
  FlaskConical,
  GraduationCap,
  Microscope,
  Sigma,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SubjectColor, SubjectIcon } from "@tuition/shared";

export const subjectIconMap: Record<SubjectIcon, LucideIcon> = {
  calculator: Calculator,
  sigma: Sigma,
  cap: GraduationCap,
  book: BookOpen,
  flask: FlaskConical,
  microscope: Microscope,
  brain: Brain,
  code: Code2,
};

export const subjectTones: Record<SubjectColor, { bg: string; fg: string }> = {
  indigo: { bg: "var(--indigo-soft)", fg: "var(--indigo)" },
  orange: { bg: "var(--orange-soft)", fg: "var(--orange)" },
  emerald: { bg: "var(--emerald-soft)", fg: "var(--emerald)" },
  rose: { bg: "var(--rose-soft)", fg: "var(--rose)" },
};
