import React from 'react';
import { Layout, Menu } from 'antd';
import { LayoutDashboard, FolderKanban, Briefcase, Code2, Glasses, Mail, ServerCog } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import { scrollToSection } from '../utils/scrollToSection';
import './MainLayout.css';

const { Sider, Content } = Layout;

const menuItems = [
  { key: 'dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
  { key: 'what-i-build', icon: <ServerCog size={20} />, label: 'What I Build' },
  { key: 'projects', icon: <FolderKanban size={20} />, label: 'Projects' },
  { key: 'experience', icon: <Briefcase size={20} />, label: 'Experience' },
  { key: 'skills', icon: <Code2 size={20} />, label: 'Skills' },
  { key: 'xr', icon: <Glasses size={20} />, label: 'XR Showcase' },
  { key: 'connect', icon: <Mail size={20} />, label: 'Connect' },
];

const MOBILE_QUERY = '(max-width: 991.98px)';

const MainLayout = ({ children }) => {
  const [activeKey, setActiveKey] = React.useState('dashboard');
  const [collapsed, setCollapsed] = React.useState(() => window.matchMedia(MOBILE_QUERY).matches);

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
    scrollToSection(key);
    if (window.matchMedia(MOBILE_QUERY).matches) {
      setCollapsed(true);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh', background: 'transparent' }}>
      <Sider 
        width={260} 
        className="glass-sidebar"
        breakpoint="lg"
        collapsedWidth="0"
        collapsed={collapsed}
        onCollapse={setCollapsed}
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
      {!collapsed && <div className="menu-backdrop" onClick={() => setCollapsed(true)} aria-hidden="true" />}
      <ThemeToggle className={`layout-theme-toggle ${collapsed ? '' : 'menu-open'}`} />
      <Layout style={{ background: 'transparent' }}>
        <Content className="main-content">
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
