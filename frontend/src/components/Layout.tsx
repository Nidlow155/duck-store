import { HomeFilled, ShoppingCartOutlined } from '@ant-design/icons';
import { Layout as AntLayout, Menu, theme } from 'antd';
import { Link, Outlet, useLocation } from 'react-router';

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
      <AntLayout.Header style={{ borderBottom: border, fontSize: 20, fontWeight: 600 }}>
        Duck Store Platform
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
