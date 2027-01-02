import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./app/AppShell";
import { roleHome } from "./app/role";
import { useAuth } from "./context/AuthContext";
import LoginPage from "./pages/LoginPage";
import StudentHomePage from "./pages/student/StudentHomePage";
import StudentSubjectsPage from "./pages/student/StudentSubjectsPage";
import StudentGradesPage from "./pages/student/StudentGradesPage";
import StudentAgendaPage from "./pages/student/StudentAgendaPage";
import StudentSubjectPage from "./pages/student/StudentSubjectPage";
import StudentAssignmentPage from "./pages/student/StudentAssignmentPage";
import TeacherHomePage from "./pages/teacher/TeacherHomePage";
import TeacherSubjectsPage from "./pages/teacher/TeacherSubjectsPage";
import TeacherGradingPage from "./pages/teacher/TeacherGradingPage";
import TeacherSubjectPage from "./pages/teacher/TeacherSubjectPage";
import TeacherUploadPage from "./pages/teacher/TeacherUploadPage";
import TeacherGradeSelectPage from "./pages/teacher/TeacherGradeSelectPage";
import TeacherGradeEntryPage from "./pages/teacher/TeacherGradeEntryPage";
import TeacherSubmissionsPage from "./pages/teacher/TeacherSubmissionsPage";
import TeacherSubmissionPage from "./pages/teacher/TeacherSubmissionPage";
import TeacherSettingsPage from "./pages/teacher/TeacherSettingsPage";
import AdminInstancesPage from "./pages/admin/AdminInstancesPage";
import AdminCreateInstancePage from "./pages/admin/AdminCreateInstancePage";
import AdminAssignPage from "./pages/admin/AdminAssignPage";
import AdminPeoplePage from "./pages/admin/AdminPeoplePage";
import AdminCreateProfilePage from "./pages/admin/AdminCreateProfilePage";
import AdminManageProfilePage from "./pages/admin/AdminManageProfilePage";
import AdminCommentsPage from "./pages/admin/AdminCommentsPage";

function HomeRedirect() {
  const { activeAccount } = useAuth();
  return (
    <Navigate
      to={activeAccount ? roleHome[activeAccount.user.role] : "/login"}
      replace
    />
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route element={<AppShell />}>
          <Route index element={<HomeRedirect />} />

          <Route path="student">
            <Route index element={<Navigate to="/student/home" replace />} />
            <Route path="home" element={<StudentHomePage />} />
            <Route path="subjects" element={<StudentSubjectsPage />} />
            <Route path="grades" element={<StudentGradesPage />} />
            <Route path="agenda" element={<StudentAgendaPage />} />
            <Route
              path="subjects/:subjectId"
              element={<StudentSubjectPage />}
            />
            <Route
              path="subjects/:subjectId/:tab"
              element={<StudentSubjectPage />}
            />
            <Route
              path="subjects/:subjectId/assignments/:assignmentId"
              element={<StudentAssignmentPage />}
            />
          </Route>

          <Route path="teacher">
            <Route index element={<Navigate to="/teacher/home" replace />} />
            <Route path="home" element={<TeacherHomePage />} />
            <Route path="subjects" element={<TeacherSubjectsPage />} />
            <Route path="grading" element={<TeacherGradingPage />} />
            <Route
              path="subject/:subjectId"
              element={<TeacherSubjectPage />}
            />
            <Route
              path="subject/:subjectId/:tab"
              element={<TeacherSubjectPage />}
            />
            <Route
              path="upload/:subjectId/:mode"
              element={<TeacherUploadPage />}
            />
            <Route
              path="grade-select/:subjectId"
              element={<TeacherGradeSelectPage />}
            />
            <Route
              path="grade-entry/:subjectId/:assessmentId"
              element={<TeacherGradeEntryPage />}
            />
            <Route
              path="submissions/:subjectId/:assignmentId"
              element={<TeacherSubmissionsPage />}
            />
            <Route
              path="submission/:subjectId/:assignmentId/:studentId"
              element={<TeacherSubmissionPage />}
            />
            <Route
              path="settings/:subjectId"
              element={<TeacherSettingsPage />}
            />
          </Route>

          <Route path="admin">
            <Route index element={<Navigate to="/admin/instances" replace />} />
            <Route path="instances" element={<AdminInstancesPage />} />
            <Route
              path="instances/new"
              element={<AdminCreateInstancePage />}
            />
            <Route
              path="instances/:instanceId/assignments"
              element={<AdminAssignPage />}
            />
            <Route path="people" element={<AdminPeoplePage />} />
            <Route path="comments" element={<AdminCommentsPage />} />
            <Route
              path="profiles/new"
              element={<AdminCreateProfilePage />}
            />
            <Route
              path="profiles/:personId"
              element={<AdminManageProfilePage />}
            />
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
