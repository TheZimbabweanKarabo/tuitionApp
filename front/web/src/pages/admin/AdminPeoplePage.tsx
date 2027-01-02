import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  Pencil,
  UserPlus,
  Users,
} from "lucide-react";
import type { DirectoryPerson } from "@tuition/shared";
import { useAuth } from "../../context/AuthContext";
import {
  useWorkspace,
  useWorkspaceSnapshot,
} from "../../context/WorkspaceContext";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  PillFilters,
  SearchField,
} from "../../components/ui";
import styles from "./AdminPeoplePage.module.css";

type StatusFilter = "active" | "blocked" | "archived";

const STATUS_OPTIONS: Array<{ key: StatusFilter; label: string; status: DirectoryPerson["status"] }> = [
  { key: "active", label: "Active", status: "Active" },
  { key: "blocked", label: "Blocked", status: "Sign-in blocked" },
  { key: "archived", label: "Archived", status: "Archived" },
];

const FORM_OPTIONS = ["Form 1", "Form 2", "Form 3", "Form 4"] as const;

function normalizeForm(value: string | undefined) {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export default function AdminPeoplePage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const { activeAccount, request } = useAuth();
  const { reload } = useWorkspace();
  const directoryPeople = snapshot.directoryPeople;
  const filterTabs = [
    `All People (${directoryPeople.length})`,
    `Faculty (${snapshot.facultyDirectory.length})`,
    `Students (${snapshot.studentDirectory.length})`,
  ];
  const [filter, setFilter] = useState(filterTabs[0]);
  const activeFilter = filterTabs.includes(filter) ? filter : filterTabs[0];
  const [query, setQuery] = useState("");
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, DirectoryPerson["status"]>
  >({});
  const [statusFilters, setStatusFilters] = useState<StatusFilter[]>([]);
  const [formFilters, setFormFilters] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const showingStudents = activeFilter === filterTabs[2];

  const toggleStatusFilter = (key: StatusFilter) => {
    setStatusFilters((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };
  const toggleFormFilter = (form: string) => {
    setFormFilters((prev) => (prev.includes(form) ? prev.filter((item) => item !== form) : [...prev, form]));
  };

  const selectedStatuses = useMemo(
    () => new Set(STATUS_OPTIONS.filter((option) => statusFilters.includes(option.key)).map((option) => option.status)),
    [statusFilters],
  );
  const selectedForms = useMemo(() => new Set(formFilters.map(normalizeForm)), [formFilters]);

  const filtered = directoryPeople.filter((person) => {
    const status = statusOverrides[person.id] ?? person.status;
    const matchesTab =
      activeFilter === filterTabs[0] ||
      (activeFilter === filterTabs[1] && person.role === "Faculty") ||
      (activeFilter === filterTabs[2] && person.role === "Student");
    if (!matchesTab) return false;

    if (selectedStatuses.size > 0 && !selectedStatuses.has(status)) return false;

    if (showingStudents && selectedForms.size > 0) {
      const personForm = normalizeForm(person.form);
      if (!selectedForms.has(personForm)) return false;
    }

    const matchesQuery = `${person.name} ${person.role} ${status} ${person.department ?? ""} ${person.directoryId ?? ""} ${person.form ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return matchesQuery;
  });

  const toggleArchive = async (person: DirectoryPerson) => {
    if (!activeAccount) return;
    const current = statusOverrides[person.id] ?? person.status;
    const next: DirectoryPerson["status"] =
      current === "Archived" ? "Active" : "Archived";
    setStatusOverrides((prev) => ({ ...prev, [person.id]: next }));
    setNotice(null);
    try {
      await request(activeAccount.user.id, `/users/${person.id}/status`, {
        method: "POST",
        body: { status: next === "Archived" ? "archived" : "active" },
      });
      await reload();
      setNotice(
        `${person.name} ${next === "Archived" ? "archived" : "unarchived"}.`,
      );
    } catch (error) {
      setStatusOverrides((prev) => ({ ...prev, [person.id]: current }));
      setNotice(
        error instanceof Error
          ? error.message
          : "Could not update account status.",
      );
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Faculty & Students"
        subtitle="Select a person to manage assigned subjects, password, and sign-in access."
        tools={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search name, role, status..."
          />
        }
      />

      <div className={styles.toolbar}>
        <PillFilters
          options={filterTabs}
          value={activeFilter}
          onChange={(value) => {
            setFilter(value);
            if (value !== filterTabs[2]) setFormFilters([]);
          }}
        />
        <Button
          label="New Profile"
          icon={UserPlus}
          onClick={() => navigate("/admin/profiles/new")}
        />
      </div>

      <Card className={styles.filtersCard}>
        <div className={styles.filterGroup}>
          <span className={styles.filterLabel}>Status</span>
          <div className={styles.filterChips}>
            {STATUS_OPTIONS.map((option) => {
              const active = statusFilters.includes(option.key);
              return (
                <button
                  key={option.key}
                  type="button"
                  className={`${styles.filterChip} ${active ? styles.filterChipActive : ""}`}
                  aria-pressed={active}
                  onClick={() => toggleStatusFilter(option.key)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {showingStudents ? (
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>Form</span>
            <div className={styles.filterChips}>
              {FORM_OPTIONS.map((form) => {
                const active = formFilters.includes(form);
                return (
                  <button
                    key={form}
                    type="button"
                    className={`${styles.filterChip} ${active ? styles.filterChipActive : ""}`}
                    aria-pressed={active}
                    onClick={() => toggleFormFilter(form)}
                  >
                    {form}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </Card>

      {notice ? <Notice>{notice}</Notice> : null}

      {filtered.length ? (
        <Card className={styles.panel}>
          <div className={styles.list}>
            {filtered.map((person) => {
              const status = statusOverrides[person.id] ?? person.status;
              const blocked = status === "Sign-in blocked";
              const archived = status === "Archived";
              const meta =
                person.role === "Faculty"
                  ? `${status} • ${person.department} • ${person.subjectCount} assigned ${person.subjectCount === 1 ? "subject" : "subjects"}`
                  : `${status} • ID #${person.directoryId} • ${person.form} • ${person.subjectCount} subjects`;
              return (
                <Card
                  key={person.id}
                  tone="paper"
                  className={styles.personRow}
                >
                  <Avatar
                    initials={person.initials}
                    tone={person.role === "Faculty" ? "dark" : "light"}
                    size={40}
                  />
                  <div className={styles.copy}>
                    <div className={styles.nameRow}>
                      <h2 className={styles.name}>{person.name}</h2>
                      <Badge label={person.role} tone="neutral" />
                    </div>
                    <p
                      className={`${styles.meta} ${blocked ? styles.metaBlocked : ""} ${archived ? styles.metaArchived : ""}`}
                    >
                      {meta}
                    </p>
                  </div>
                  <div className={styles.actions}>
                    <Button
                      label="Edit"
                      icon={Pencil}
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        navigate(`/admin/profiles/${person.id}`)
                      }
                    />
                    <Button
                      label={archived ? "Unarchive" : "Archive"}
                      icon={archived ? ArchiveRestore : Archive}
                      size="sm"
                      variant="secondary"
                      onClick={() => void toggleArchive(person)}
                    />
                  </div>
                </Card>
              );
            })}
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={Users}
          title="No people found"
          message="Try a different filter or search term."
        />
      )}
    </div>
  );
}
