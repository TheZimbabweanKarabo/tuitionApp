import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Info,
  Search,
  UploadCloud,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { SubjectColor, SubjectIcon } from "@tuition/shared";
import { RoleSwitcher } from "../app/RoleSwitcher";
import { subjectIconMap, subjectTones } from "./subjectVisuals";
import styles from "./ui.module.css";

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function SubjectIconTile({
  icon,
  color,
  size = 42,
}: {
  icon: SubjectIcon;
  color: SubjectColor;
  size?: number;
}) {
  const Icon = subjectIconMap[icon];
  const tone = subjectTones[color];
  return (
    <span
      className={styles.subjectTile}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        backgroundColor: tone.bg,
        color: tone.fg,
      }}
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} />
    </span>
  );
}

export interface SubjectSelectOption {
  id: string;
  label: string;
  icon: SubjectIcon;
  color: SubjectColor;
}

export function SubjectSelect({
  options,
  value,
  onChange,
  label = "Subject",
  className,
}: {
  options: SubjectSelectOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}) {
  const selected = options.find((option) => option.id === value) ?? options[0];
  if (!selected) return null;
  return (
    <label className={cx(styles.subjectSelectField, className)}>
      <span className={styles.subjectSelectLabel}>{label}</span>
      <span className={styles.subjectSelectControl}>
        <SubjectIconTile
          icon={selected.icon}
          color={selected.color}
          size={26}
        />
        <select
          className={styles.subjectSelectInput}
          value={selected.id}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={15}
          strokeWidth={2.2}
          className={styles.subjectSelectChevron}
        />
      </span>
    </label>
  );
}

export function Avatar({
  initials,
  tone = "light",
  size = 40,
}: {
  initials: string;
  tone?: "dark" | "light";
  size?: number;
}) {
  return (
    <span
      className={cx(styles.avatar, tone === "dark" ? styles.avatarDark : styles.avatarLight)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.33) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export type BadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "indigo"
  | "orange"
  | "emerald"
  | "rose";

export function Badge({
  label,
  tone = "neutral",
  dot = false,
  icon: Icon,
  className,
}: {
  label: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <span className={cx(styles.badge, styles[`badge_${tone}`], className)}>
      {dot ? <span className={styles.badgeDot} /> : null}
      {Icon ? <Icon size={12} strokeWidth={2.4} /> : null}
      {label}
    </span>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label?: string;
  variant?: "primary" | "secondary" | "ghost" | "dangerSoft" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  fullWidth?: boolean;
}

export function Button({
  label,
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconRight: IconRight,
  fullWidth = false,
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  const iconSize = size === "sm" ? 14 : size === "lg" ? 18 : 16;
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        styles[`button_${variant}`],
        styles[`button_${size}`],
        fullWidth && styles.buttonFull,
        className,
      )}
      {...rest}
    >
      {Icon ? <Icon size={iconSize} strokeWidth={2.2} /> : null}
      {children ?? label}
      {IconRight ? <IconRight size={iconSize} strokeWidth={2.2} /> : null}
    </button>
  );
}

export function RoundIconButton({
  icon: Icon,
  label,
  onClick,
  variant = "light",
  size = 40,
  className,
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  variant?: "light" | "dark" | "surface";
  size?: number;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx(styles.roundButton, styles[`roundButton_${variant}`], className)}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.42)} strokeWidth={2.1} />
    </button>
  );
}

export function Card({
  children,
  className,
  tone = "surface",
}: {
  children: ReactNode;
  className?: string;
  tone?: "surface" | "paper";
}) {
  return (
    <div
      className={cx(
        styles.card,
        tone === "paper" ? styles.cardPaper : styles.cardSurface,
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  title,
  meta,
  action,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={styles.sectionHeading}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <div className={styles.sectionAside}>
        {meta ? <span className={styles.sectionMeta}>{meta}</span> : null}
        {action}
      </div>
    </div>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <label className={cx(styles.searchField, className)}>
      <Search size={17} strokeWidth={2.1} className={styles.searchIcon} />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={styles.searchInput}
      />
    </label>
  );
}

export interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helper?: string;
  textarea?: boolean;
  rows?: number;
  type?: "text" | "email" | "password" | "number" | "date" | "datetime-local";
  className?: string;
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  helper,
  textarea = false,
  rows = 4,
  type = "text",
  className,
}: FieldProps) {
  return (
    <label className={cx(styles.field, className)}>
      <span className={styles.fieldLabel}>{label}</span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={rows}
          className={cx(styles.input, styles.textarea)}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={styles.input}
        />
      )}
      {helper ? <span className={styles.fieldHelper}>{helper}</span> : null}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  icon: Icon,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  icon?: LucideIcon;
}) {
  const control = (
    <>
      {Icon ? <Icon size={18} className={styles.toggleIcon} /> : null}
      <span className={styles.toggleCopy}>
        {label ? <span className={styles.toggleLabel}>{label}</span> : null}
        {description ? (
          <span className={styles.toggleDescription}>{description}</span>
        ) : null}
      </span>
      <span
        className={cx(styles.toggleTrack, checked ? styles.toggleTrackOn : styles.toggleTrackOff)}
        aria-hidden="true"
      >
        <span
          className={cx(styles.toggleKnob, checked ? styles.toggleKnobOn : styles.toggleKnobOff)}
        />
      </span>
    </>
  );

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? "Toggle"}
      onClick={() => onChange(!checked)}
      className={label ? styles.toggleRow : styles.toggleBare}
    >
      {control}
    </button>
  );
}

export function UnderlineTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ key: string; label: string }>;
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className={styles.tabsBar} role="tablist">
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={cx(styles.tabButton, active && styles.tabButtonActive)}
            onClick={() => onChange(tab.key)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function PillFilters({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.pillFilters}>
      {options.map((option) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={cx(styles.pillFilter, active ? styles.pillFilterActive : styles.pillFilterIdle)}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({
  tone = "success",
  children,
}: {
  tone?: "success" | "neutral";
  children: ReactNode;
}) {
  const Icon = tone === "success" ? CheckCircle2 : Info;
  return (
    <div
      role="status"
      className={cx(styles.notice, tone === "success" ? styles.noticeSuccess : styles.noticeNeutral)}
    >
      <Icon size={17} strokeWidth={2.2} />
      <span>{children}</span>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  action,
}: {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className={styles.emptyState}>
      <span className={styles.emptyIcon}>
        <Icon size={22} strokeWidth={2} />
      </span>
      <p className={styles.emptyTitle}>{title}</p>
      <p className={styles.emptyMessage}>{message}</p>
      {action ? <div className={styles.emptyAction}>{action}</div> : null}
    </div>
  );
}

export function FileDropzone({
  title,
  hint,
  fileName,
  onBrowse,
  accept,
  inputRef,
  onFileChange,
}: {
  title: string;
  hint: string;
  fileName: string | null;
  onBrowse: () => void;
  accept?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onFileChange?: (file: File | null) => void;
}) {
  return (
    <div
      className={cx(styles.dropzone, fileName && styles.dropzoneFilled)}
      onClick={onBrowse}
      role="group"
      aria-label="File upload"
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(event) => onFileChange?.(event.target.files?.[0] ?? null)}
      />
      <span className={styles.dropzoneIcon}>
        <UploadCloud size={22} strokeWidth={2} />
      </span>
      <p className={styles.dropzoneTitle}>{fileName ?? title}</p>
      <p className={styles.dropzoneHint}>{hint}</p>
      <Button
        label={fileName ? "Replace File" : "Browse File"}
        size="sm"
        variant="ghost"
        onClick={(event) => {
          event.stopPropagation();
          onBrowse();
        }}
      />
    </div>
  );
}

export function PageHeader({
  title,
  titleAccessory,
  subtitle,
  backTo,
  leading,
  tools,
  actions,
}: {
  title: string;
  titleAccessory?: ReactNode;
  subtitle?: ReactNode;
  backTo?: string;
  leading?: ReactNode;
  tools?: ReactNode;
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className={styles.pageHeader}>
      <div className={styles.headerLeft}>
        {backTo ? (
          <RoundIconButton
            icon={ArrowLeft}
            label="Go back"
            onClick={() => navigate(backTo)}
            variant="light"
            size={42}
          />
        ) : null}
        {leading}
        <div className={styles.titleBlock}>
          <div className={styles.titleLine}>
            <h1 className={styles.pageTitle}>{title}</h1>
            {titleAccessory}
          </div>
          {subtitle ? <p className={styles.pageSubtitle}>{subtitle}</p> : null}
        </div>
      </div>
      <div
        className={cx(
          styles.headerRight,
          !tools && !actions && styles.headerRightSolo,
        )}
      >
        {tools}
        <div className={styles.roleSlot}>
          <RoleSwitcher />
        </div>
        {actions}
      </div>
    </header>
  );
}
