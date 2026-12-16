import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  Pencil,
  UserPlus,
  Users,
} from "lucide-react";
import {
  directoryPeople,
  type DirectoryPerson,
} from "@tuition/shared";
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

const filterTabs = ["All People (8)", "Faculty (4)", "Students (4)"];

export default function AdminPeoplePage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState(filterTabs[0]);
  const [query, setQuery] = useState("");
  const [statusOverrides, setStatusOverrides] = useState<
    Record<string, DirectoryPerson["status"]>
  >({});
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = directoryPeople.filter((person) => {
    const status = statusOverrides[person.id] ?? person.status;
    const matchesTab =
      filter === filterTabs[0] ||
      (filter === filterTabs[1] && person.role === "Faculty") ||
      (filter === filterTabs[2] && person.role === "Student");
    const matchesQuery = `${person.name} ${person.role} ${status} ${person.department ?? ""} ${person.directoryId ?? ""} ${person.form ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return matchesTab && matchesQuery;
  });

  const toggleArchive = (person: DirectoryPerson) => {
    const current = statusOverrides[person.id] ?? person.status;
    const next = current === "Archived" ? "Active" : "Archived";
    setStatusOverrides((prev) => ({ ...prev, [person.id]: next }));
    setNotice(
      `${person.name} ${next === "Archived" ? "archived" : "unarchived"}.`,
    );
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
          value={filter}
          onChange={setFilter}
        />
        <Button
          label="New Profile"
          icon={UserPlus}
          onClick={() => navigate("/admin/profiles/new")}
        />
      </div>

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
                      onClick={() => toggleArchive(person)}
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
