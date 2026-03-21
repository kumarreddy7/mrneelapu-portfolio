import React from 'react';
import { Layout, Menu } from 'antd';
import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, Briefcase, Code2, Glasses, Mail } from 'lucide-react';
import './MainLayout.css';

const { Sider, Content } = Layout;

const MainLayout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { key: '/', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { key: '/projects', icon: <FolderKanban size={20} />, label: 'Projects' },
    { key: '/experience', icon: <Briefcase size={20} />, label: 'Experience' },
    { key: '/skills', icon: <Code2 size={20} />, label: 'Skills' },
    { key: '/xr', icon: <Glasses size={20} />, label: 'XR Showcase' },
    { key: '/connect', icon: <Mail size={20} />, label: 'Connect' },
  ];

  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Sider 
        width={260} 
        className="glass-sidebar"
        breakpoint="lg"
        collapsedWidth="0"
      >
        <div className="sidebar-header">
          <h2 className="text-gradient">Mr Neelapu</h2>
          <span className="subtitle">Game Developer</span>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          className="sidebar-menu"
        />
      </Sider>
      <Layout style={{ background: 'transparent' }}>
        <Content className="main-content">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
