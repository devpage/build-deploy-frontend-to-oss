import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from 'antd';
import LoginPage from './pages/LoginPage';
import ProjectListPage from './pages/ProjectListPage';
import BuildListPage from './pages/BuildListPage';
import OSSConfigPage from './pages/OSSConfigPage';
import MainLayout from './components/MainLayout';
import { useAuthStore } from './stores/auth.store';
import api from './services/api';

function App() {
  const { isAuthenticated, setAuth } = useAuthStore();

  useEffect(() => {
    // 检查登录状态
    if (isAuthenticated) {
      api.getMe().then((user) => {
        const token = localStorage.getItem('token');
        if (token) {
          setAuth(user, token);
        }
      }).catch(() => {
        useAuthStore.getState().logout();
      });
    }
  }, [isAuthenticated, setAuth]);

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Navigate to="/projects" replace />} />
        <Route path="projects" element={<ProjectListPage />} />
        <Route path="builds" element={<BuildListPage />} />
        <Route path="oss-configs" element={<OSSConfigPage />} />
        <Route path="*" element={<Navigate to="/projects" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
