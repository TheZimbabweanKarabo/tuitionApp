import { Link, useNavigate } from "react-router-dom";
import { Clock, FlaskConical, Table2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  currentTeacher,
  getSubject,
  teacherAssignedSubjectIds,
  teacherHomeActivity,
  type TeacherActivityItem,
} from "@tuition/shared";
import {
  Button,
  Card,
  PageHeader,
  SectionHeading,
  SubjectIconTile,
} from "../../components/ui";
import { subjectTones } from "../../components/subjectVisuals";
import styles from "./TeacherHomePage.module.css";

const activityIcons: Record<TeacherActivityItem["icon"], LucideIcon> = {
  clock: Clock,
  lab: FlaskConical,
  table: Table2,
};

export default function TeacherHomePage() {
  const navigate = useNavigate();
  const subjects = teacherAssignedSubjectIds.map(getSubject);
  const enrolled = subjects.reduce(
    (total, subject) => total + subject.studentsCount,
    0,
  );

  return (
    <div className={styles.page}>
      <PageHeader
        title={`Hello, ${currentTeacher.greetingName}!`}
        subtitle={`${currentTeacher.submissionsToGrade} submissions are ready for your review.`}
      />

      <div className={styles.statsGrid}>
        <Card className={styles.statCard}>
          <span className={styles.statValue}>{currentTeacher.activeSubjects}</span>
          <span className={styles.statLabel}>Active Subjects</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statValue}>{currentTeacher.submissionsToGrade}</span>
          <span className={styles.statLabel}>Submissions to Grade</span>
        </Card>
        <Card className={styles.statCard}>
          <span className={styles.statValue}>{enrolled}</span>
          <span className={styles.statLabel}>Enrolled Students</span>
        </Card>
      </div>

      <div className={styles.columns}>
        <div className={styles.mainColumn}>
          <SectionHeading title="Recent Activity" />
          <div className={styles.activityList}>
            {teacherHomeActivity.map((activity) => {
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
                    label={activity.actionLabel}
                    size="sm"
                    variant={
                      activity.actionStyle === "dark" ? "primary" : "secondary"
                    }
                    onClick={() => navigate(activity.target)}
                  />
                </Card>
              );
            })}
          </div>
        </div>

        <aside className={styles.sideColumn}>
          <Card className={styles.sideCard}>
            <div className={styles.sideHeader}>
              <h2 className={styles.sideTitle}>Your Subjects</h2>
              <Link to="/teacher/subjects" className={styles.sideLink}>
                Manage
              </Link>
            </div>
            <div className={styles.subjectList}>
              {subjects.map((subject) => (
                <Link
                  key={subject.id}
                  to={`/teacher/subject/${subject.id}/content`}
                  className={styles.subjectRow}
                >
                  <SubjectIconTile
                    icon={subject.icon}
                    color={subject.color}
                    size={38}
                  />
                  <span className={styles.subjectCopy}>
                    <span className={styles.subjectName}>{subject.displayName}</span>
                    <span className={styles.subjectMeta}>
                      {subject.term} • {subject.studentsCount} students
                    </span>
                  </span>
                  <span className={styles.subjectChevron}>→</span>
                </Link>
              ))}
            </div>
          </Card>

          <Card className={styles.sideCard}>
            <div className={styles.sideHeader}>
              <h2 className={styles.sideTitle}>Quick Actions</h2>
            </div>
            <div className={styles.quickActions}>
              <Button
                label="Open Grading Queue"
                fullWidth
                onClick={() => navigate("/teacher/grading")}
              />
              <Button
                label="Upload Notes"
                fullWidth
                variant="secondary"
                onClick={() => navigate("/teacher/upload/math-a/notes")}
              />
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
