import React from 'react';
import { Layout, Menu } from 'antd';
import { LayoutDashboard, FolderKanban, Briefcase, Code2, Glasses, Mail, ServerCog } from 'lucide-react';
import './MainLayout.css';

const { Sider, Content } = Layout;

const MainLayout = ({ children }) => {
  const [activeKey, setActiveKey] = React.useState('dashboard');

  const menuItems = [
    { key: 'dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { key: 'what-i-build', icon: <ServerCog size={20} />, label: 'Capabilities' },
    { key: 'projects', icon: <FolderKanban size={20} />, label: 'Projects' },
    { key: 'experience', icon: <Briefcase size={20} />, label: 'Experience' },
    { key: 'skills', icon: <Code2 size={20} />, label: 'Skills' },
    { key: 'xr', icon: <Glasses size={20} />, label: 'XR Showcase' },
    { key: 'connect', icon: <Mail size={20} />, label: 'Connect' },
  ];

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveKey(entry.target.id);
          }
        });
      },
      { rootMargin: '-40% 0px -40% 0px' }
    );

    menuItems.forEach((item) => {
      const el = document.getElementById(item.key);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const handleMenuClick = ({ key }) => {
    const element = document.getElementById(key);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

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
          selectedKeys={[activeKey]}
          items={menuItems}
          onClick={handleMenuClick}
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
