import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  FileText,
  FlaskConical,
  Inbox,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  allAssignments,
  currentStudent,
  getSubject,
  studentHomeActivities,
  type StudentActivityItem,
} from "@tuition/shared";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  PillFilters,
  SectionHeading,
  SubjectIconTile,
} from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./StudentHomePage.module.css";

const activityIcons: Record<StudentActivityItem["icon"], LucideIcon> = {
  file: FileText,
  flash: Zap,
  lab: FlaskConical,
  book: BookOpen,
};

const activityFilters = ["All", "Materials", "Deadlines"];

export default function StudentHomePage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All");

  const math = getSubject("math-a");
  const activities = studentHomeActivities.filter((activity) => {
    if (filter === "Materials") return activity.category === "materials";
    if (filter === "Deadlines") return activity.category === "deadlines";
    return true;
  });
  const upcoming = allAssignments
    .filter((assignment) => assignment.status === "pending")
    .slice(0, 3);

  const openActivity = (activity: StudentActivityItem) => {
    if (activity.category === "materials") {
      navigate(`/student/subjects/${activity.subjectId}/notes`);
    } else {
      navigate(`/student/subjects/${activity.subjectId}/assignments`);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title={`Hello, ${currentStudent.firstName}!`}
        subtitle="It's good to see you again."
      />

      <div className={styles.columns}>
        <div className={styles.mainColumn}>
          <Card className={styles.heroCard}>
            <div className={styles.heroLeft}>
              <SubjectIconTile icon={math.icon} color={math.color} size={52} />
              <div className={styles.heroCopy}>
                <span className={styles.heroEyebrow}>Continue learning</span>
                <h2 className={styles.heroTitle}>{math.displayName}</h2>
                <p className={styles.heroMeta}>
                  {math.teacher} • {math.schedule} • {math.room}
                </p>
              </div>
            </div>
            <Button
              label="Continue"
              onClick={() =>
                navigate(`/student/subjects/${math.id}/notes`)
              }
            />
          </Card>

          <SectionHeading
            title="Recent Activity"
            action={<PillFilters options={activityFilters} value={filter} onChange={setFilter} />}
          />

          <div className={styles.activityList}>
            {activities.length ? (
              activities.map((activity) => {
                const Icon = activityIcons[activity.icon];
                const tone = subjectTones[activity.tone];
                return (
                  <Card key={activity.id} className={styles.activityCard}>
                    <span
                      className={styles.activityIcon}
                      style={{ backgroundColor: tone.bg, color: tone.fg }}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </span>
                    <div className={styles.activityCopy}>
                      <h3 className={styles.activityTitle}>{activity.title}</h3>
                      <p className={styles.activityMeta}>{activity.subtitle}</p>
                    </div>
                    <Button
                      label="Open"
                      size="sm"
                      onClick={() => openActivity(activity)}
                    />
                  </Card>
                );
              })
            ) : (
              <EmptyState
                icon={Inbox}
                title="Nothing here yet"
                message="Try a different activity filter."
              />
            )}
          </div>
        </div>

        <aside className={styles.sideColumn}>
          <Card className={styles.sideCard}>
            <div className={styles.sideHeader}>
              <h2 className={styles.sideTitle}>Your Subjects</h2>
              <Link to="/student/subjects" className={styles.sideLink}>
                View all
              </Link>
            </div>
            <div className={styles.subjectList}>
              {currentStudent.subjectIds.map((subjectId) => {
                const subject = getSubject(subjectId);
                return (
                  <Link
                    key={subject.id}
                    to={`/student/subjects/${subject.id}/notes`}
                    className={styles.subjectRow}
                  >
                    <SubjectIconTile
                      icon={subject.icon}
                      color={subject.color}
                      size={38}
                    />
                    <span className={styles.subjectCopy}>
                      <span className={styles.subjectName}>
                        {subject.displayName}
                      </span>
                      <span className={styles.subjectMeta}>
                        {subject.teacher}
                      </span>
                    </span>
                    <Badge label={`${subject.studentGrade}%`} tone="neutral" />
                  </Link>
                );
              })}
            </div>
          </Card>

          <Card className={styles.sideCard}>
            <div className={styles.sideHeader}>
              <h2 className={styles.sideTitle}>Upcoming Deadlines</h2>
              <Link to="/student/agenda" className={styles.sideLink}>
                All work
              </Link>
            </div>
            <div className={styles.deadlineList}>
              {upcoming.map((assignment) => {
                const subject = getSubject(assignment.subjectId);
                return (
                  <Link
                    key={assignment.id}
                    to={`/student/subjects/${assignment.subjectId}/assignments/${assignment.id}`}
                    className={styles.deadlineRow}
                  >
                    <span className={styles.deadlineCopy}>
                      <span className={styles.deadlineTitle}>
                        {assignment.title}
                      </span>
                      <span className={styles.deadlineMeta}>
                        {subject.displayName} • {assignment.dueLabel}
                      </span>
                    </span>
                    <span className={styles.deadlinePoints}>
                      {assignment.points} pts
                    </span>
                  </Link>
                );
              })}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
