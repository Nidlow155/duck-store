import { HomeFilled, ShoppingCartOutlined } from '@ant-design/icons';
import { Flex, Layout as AntLayout, theme } from 'antd';
import { NavLink, Outlet } from 'react-router';
import { AccountMenu } from '../features/auth/AccountMenu';

export function Layout() {
  const { token } = theme.useToken();
  const border = `1px solid ${token.colorBorderSecondary}`;

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <AntLayout.Header style={{ height: 'auto', lineHeight: 'normal', borderBottom: border }}>
        {/* Wraps, so the header grows instead of overlapping the page on narrow screens. */}
        <Flex wrap justify="space-between" align="center" gap="small" style={{ minHeight: 48 }}>
          <span style={{ fontSize: 20, fontWeight: 600 }}>Duck Store Platform</span>
          <AccountMenu />
        </Flex>
      </AntLayout.Header>
      <AntLayout>
        <AntLayout.Sider
          theme="light"
          width={220}
          breakpoint="md"
          collapsedWidth={64}
          trigger={null}
          style={{ borderRight: border, paddingTop: 16 }}
        >
          {/* Plain links: Ant Design's Menu uses roles meant for application menus. */}
          <nav aria-label="Main">
            <NavLink to="/warehouse" className="nav-link">
              <HomeFilled aria-hidden /> <span>Warehouse</span>
            </NavLink>
            <NavLink to="/store" className="nav-link">
              <ShoppingCartOutlined aria-hidden /> <span>Store</span>
            </NavLink>
          </nav>
        </AntLayout.Sider>
        <AntLayout.Content id="main" tabIndex={-1} style={{ padding: 24 }}>
          <Outlet />
        </AntLayout.Content>
      </AntLayout>
    </AntLayout>
  );
}
