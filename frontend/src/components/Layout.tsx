import { HomeFilled, MoonOutlined, ShoppingCartOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Flex, Layout as AntLayout, Space } from 'antd';
import { NavLink, Outlet } from 'react-router';
import { AccountMenu } from '../features/auth/AccountMenu';
import styles from './Layout.module.css';

interface Props {
  isDark: boolean;
  onToggleDarkMode: () => void;
}

export function Layout({ isDark, onToggleDarkMode }: Props) {
  return (
    <AntLayout className={styles.layout}>
      <a className={styles.skipLink} href="#main">
        Skip to main content
      </a>
      <AntLayout.Header className={styles.header}>
        {/* Wraps, so the header grows instead of overlapping the page on narrow screens. */}
        <Flex wrap justify="space-between" align="center" gap="small" className={styles.headerRow}>
          <span className={styles.appName}>Duck Store Platform</span>
          <Space>
            <AccountMenu />
            <Button
              type="text"
              icon={isDark ? <SunOutlined aria-hidden /> : <MoonOutlined aria-hidden />}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              onClick={onToggleDarkMode}
            />
          </Space>
        </Flex>
      </AntLayout.Header>
      <AntLayout>
        <AntLayout.Sider
          theme="light"
          width={220}
          breakpoint="md"
          collapsedWidth={64}
          trigger={null}
          className={styles.sidebar}
        >
          {/* Plain links: Ant Design's Menu uses roles meant for application menus. */}
          <nav aria-label="Main">
            <NavLink to="/warehouse" className={styles.navLink}>
              <HomeFilled aria-hidden /> <span>Warehouse</span>
            </NavLink>
            <NavLink to="/store" className={styles.navLink}>
              <ShoppingCartOutlined aria-hidden /> <span>Store</span>
            </NavLink>
          </nav>
        </AntLayout.Sider>
        <AntLayout.Content id="main" tabIndex={-1} className={styles.content}>
          <Outlet />
        </AntLayout.Content>
      </AntLayout>
    </AntLayout>
  );
}
