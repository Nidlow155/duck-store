import type { ThemeConfig } from 'antd';

/** Ant Design's defaults, adjusted to match the mockup. */
export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#0b57d0',
    colorLink: '#0b57d0',
    colorError: '#c5221f',
    colorTextBase: '#1b2333',
  },
  components: {
    Layout: { headerBg: '#ffffff', siderBg: '#ffffff', bodyBg: '#f9fafc', headerPadding: '8px 24px' },
  },
};
