import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import { MotionConfig } from 'framer-motion';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import { useTheme } from './utils/theme';

function App() {
  const isLight = useTheme() === 'light';

  return (
    <ConfigProvider
      theme={{
        algorithm: isLight ? theme.defaultAlgorithm : theme.darkAlgorithm,
        token: {
          colorPrimary: '#3b82f6',
          colorBgBase: isLight ? '#ffffff' : '#0f172a',
          colorBgContainer: isLight ? '#ffffff' : 'rgba(30, 41, 59, 0.4)',
          colorBgElevated: isLight ? '#ffffff' : '#1e293b',
          colorBorder: isLight ? 'rgba(15, 23, 42, 0.15)' : 'rgba(255, 255, 255, 0.08)',
          fontFamily: "'Inter', sans-serif",
          borderRadius: 8,
        },
      }}
    >
      <MotionConfig reducedMotion="user">
        <Router>
          <MainLayout>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MainLayout>
        </Router>
      </MotionConfig>
    </ConfigProvider>
  );
}

export default App;
