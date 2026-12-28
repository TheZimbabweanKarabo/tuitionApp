import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarX2, ClipboardCheck, ClipboardList, Inbox } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AssignmentItem } from "@tuition/shared";
import { useWorkspaceSnapshot } from "../../context/WorkspaceContext";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  PillFilters,
  SearchField,
  SubjectIconTile,
} from "../../components/ui";
import styles from "./StudentAgendaPage.module.css";

const statusMeta: Record<
  AssignmentItem["status"],
  { label: string; tone: "success" | "warning" | "danger"; filter: string }
> = {
  pending: { label: "Pending", tone: "warning", filter: "Pending" },
  submitted: { label: "Submitted", tone: "success", filter: "Submitted" },
  "past-due": { label: "Past Due", tone: "danger", filter: "Past Due" },
};

const statusIcons: Record<AssignmentItem["status"], LucideIcon> = {
  pending: ClipboardList,
  submitted: ClipboardCheck,
  "past-due": CalendarX2,
};

export default function StudentAgendaPage() {
  const navigate = useNavigate();
  const snapshot = useWorkspaceSnapshot();
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = snapshot.allAssignments.filter((assignment) => {
    const subject = snapshot.subjects.find(
      (item) => item.id === assignment.subjectId,
    );
    const matchesFilter =
      filter === "All" || statusMeta[assignment.status].filter === filter;
    const matchesQuery = `${assignment.title} ${subject?.displayName ?? ""} ${subject?.teacher ?? ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  });

  return (
    <div className={styles.page}>
      <PageHeader
        title="Assignments"
        subtitle="Upcoming deadlines and submitted work across your subjects."
        tools={
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search assignments..."
          />
        }
      />

      <PillFilters
        options={["All", "Pending", "Submitted", "Past Due"]}
        value={filter}
        onChange={setFilter}
      />

      {filtered.length ? (
        <div className={styles.list}>
          {filtered.map((assignment) => {
            const subject = snapshot.subjects.find(
              (item) => item.id === assignment.subjectId,
            );
            const status = statusMeta[assignment.status];
            const StatusIcon = statusIcons[assignment.status];
            return (
              <Card key={assignment.id} className={styles.card}>
                {subject ? (
                  <SubjectIconTile
                    icon={subject.icon}
                    color={subject.color}
                    size={44}
                  />
                ) : null}
                <div className={styles.copy}>
                  <h2 className={styles.title}>{assignment.title}</h2>
                  <p className={styles.meta}>
                    {subject?.displayName ?? "Subject"} •{" "}
                    {assignment.submittedLabel
                      ? `${assignment.submittedLabel} • ${assignment.points} pts`
                      : `${assignment.dueLabel} • ${assignment.points} pts`}
                  </p>
                </div>
                <Badge
                  label={status.label}
                  tone={status.tone}
                  icon={StatusIcon}
                />
                <Button
                  label={assignment.actionLabel}
                  size="sm"
                  variant={
                    assignment.actionLabel === "Open" ? "primary" : "secondary"
                  }
                  onClick={() =>
                    navigate(
                      `/student/subjects/${assignment.subjectId}/assignments/${assignment.id}`,
                    )
                  }
                />
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Inbox}
          title="No assignments found"
          message="Try another status filter or search term."
        />
      )}
    </div>
  );
}
