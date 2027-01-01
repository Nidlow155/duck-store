import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface Props {
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: Props) {
  return (
    <Flex wrap justify="space-between" align="start" gap="middle" className={styles.header}>
      {/* React moves this into the document head. */}
      <title>{`${title} | Duck Store Platform`}</title>
      <div>
        <h1 className={styles.title}>{title}</h1>
        <Typography.Text type="secondary">{subtitle}</Typography.Text>
      </div>
      {action}
    </Flex>
  );
}
