import { HomeFilled, ShoppingCartOutlined } from '@ant-design/icons';
import { Flex, Layout as AntLayout, Menu, theme } from 'antd';
import { Link, Outlet, useLocation } from 'react-router';
import { AccountMenu } from '../features/auth/AccountMenu';

const menuItems = [
  { key: '/warehouse', icon: <HomeFilled />, label: <Link to="/warehouse">Warehouse</Link> },
  { key: '/store', icon: <ShoppingCartOutlined />, label: <Link to="/store">Store</Link> },
];

export function Layout() {
  const { pathname } = useLocation();
  const { token } = theme.useToken();
  const border = `1px solid ${token.colorBorderSecondary}`;

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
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
          <Menu selectedKeys={[pathname]} items={menuItems} style={{ border: 'none' }} />
        </AntLayout.Sider>
        <AntLayout.Content style={{ padding: 24 }}>
          <Outlet />
        </AntLayout.Content>
      </AntLayout>
    </AntLayout>
  );
}
