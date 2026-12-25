import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth.jsx';
import { ToastProvider } from './ui.jsx';
import { ShieldCheck } from 'lucide-react';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx').then((module) => ({ default: module.LandingPage })));
const AuthPage = lazy(() => import('./pages/AuthPage.jsx').then((module) => ({ default: module.AuthPage })));
const StudentShell = lazy(() => import('./pages/StudentWorkspace.jsx').then((module) => ({ default: module.StudentShell })));
const StudentDashboard = lazy(() => import('./pages/StudentWorkspace.jsx').then((module) => ({ default: module.StudentDashboard })));
const SubjectPage = lazy(() => import('./pages/StudentWorkspace.jsx').then((module) => ({ default: module.SubjectPage })));
const MaterialPage = lazy(() => import('./pages/StudentWorkspace.jsx').then((module) => ({ default: module.MaterialPage })));
const AdminShell = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.AdminShell })));
const AdminOverview = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.AdminOverview })));
const AdminLibrary = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.AdminLibrary })));
const AdminProfile = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.AdminProfile })));
const StudentAccess = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.StudentAccess })));
const SubjectManagement = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.SubjectManagement })));
const UploadMaterial = lazy(() => import('./pages/AdminWorkspace.jsx').then((module) => ({ default: module.UploadMaterial })));

function Protected({ role, children }) {
  const { session, profile, loading, signOut } = useAuth();
  const location = useLocation();
  if (loading) return <div className="page-loader"><span className="spinner" /><p>Loading your LearnX space…</p></div>;
  if (!session) return <Navigate to={role === 'admin' ? '/admin/login' : '/student/login'} replace state={{ from: location.pathname }} />;
  if (!profile || profile.role !== role) return <Navigate to={profile?.role === 'admin' ? '/admin' : '/student/login'} replace />;
  if (role === 'student' && profile.active === false) return <div className="page-loader"><span className="empty-icon"><ShieldCheck size={22} /></span><h2>Student access is paused</h2><p>Your LearnX account is not currently enabled.</p><button className="button button-outline button-sm" onClick={signOut}>Sign out</button></div>;
  return children;
}

function AppRoutes() {
  const { profile, session } = useAuth();
  return <>
    <Suspense fallback={<div className="page-loader"><span className="spinner" /><p>Opening your LearnX space…</p></div>}><Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/student/login" element={session && profile?.role === 'student' ? <Navigate to="/student" replace /> : <AuthPage role="student" />} />
      <Route path="/admin/login" element={session && profile?.role === 'admin' ? <Navigate to="/admin" replace /> : <AuthPage role="admin" />} />
      <Route path="/student" element={<Protected role="student"><StudentShell /></Protected>}>
        <Route index element={<StudentDashboard />} />
        <Route path="subjects/:subjectId" element={<SubjectPage />} />
        <Route path="materials/:materialId" element={<MaterialPage />} />
      </Route>
      <Route path="/admin" element={<Protected role="admin"><AdminShell /></Protected>}>
        <Route index element={<AdminOverview />} />
        <Route path="upload" element={<UploadMaterial />} />
        <Route path="library" element={<AdminLibrary />} />
        <Route path="subjects" element={<SubjectManagement />} />
        <Route path="students" element={<StudentAccess />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></Suspense>
  </>;
}

export function App() {
  return <AuthProvider><ToastProvider><AppRoutes /></ToastProvider></AuthProvider>;
}
