import { theme as antTheme, type ThemeConfig } from 'antd';

const lightColors = {
  primary: '#0b57d0',
  link: '#0b57d0',
  error: '#c5221f',
  textOnError: '#ffffff',
  text: '#1b2333',
  mutedText: '#5f6b7c',
  surface: '#ffffff',
  popup: '#ffffff',
  background: '#f9fafc',
};

const darkColors: typeof lightColors = {
  primary: '#3b82f6',
  link: '#8ab4f8',
  error: '#ff8f87',
  textOnError: '#1b0b0a',
  text: '#ffffff',
  mutedText: '#a3adba',
  surface: '#181c23',
  popup: '#20252e',
  background: '#101318',
};

/** Ant Design's defaults, adjusted to match the mockup and to meet WCAG AA contrast. */
export function createTheme(isDark: boolean): ThemeConfig {
  const colors = isDark ? darkColors : lightColors;
  return {
    algorithm: isDark ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm,
    token: {
      colorPrimary: colors.primary,
      colorLink: colors.link,
      colorError: colors.error,
      colorTextBase: colors.text,
      colorTextDescription: colors.mutedText,
      colorTextPlaceholder: colors.mutedText,
      colorBgContainer: colors.surface,
      colorBgElevated: colors.popup,
      motion: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    },
    components: {
      Button: { dangerColor: colors.textOnError },
      Layout: {
        headerBg: colors.surface,
        lightSiderBg: colors.surface,
        bodyBg: colors.background,
        headerPadding: '8px 24px',
      },
    },
  };
}
