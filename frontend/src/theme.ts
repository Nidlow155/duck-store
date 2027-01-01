import type { ThemeConfig } from 'antd';

/** Ant Design's defaults, adjusted to match the mockup and to meet WCAG AA contrast. */
export const theme: ThemeConfig = {
  token: {
    colorPrimary: '#0b57d0',
    colorLink: '#0b57d0',
    colorError: '#c5221f',
    colorTextBase: '#1b2333',
    colorTextDescription: '#5f6b7c',
    colorTextPlaceholder: '#5f6b7c',
    motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  },
  components: {
    Layout: { headerBg: '#ffffff', siderBg: '#ffffff', bodyBg: '#f9fafc', headerPadding: '8px 24px' },
  },
};
