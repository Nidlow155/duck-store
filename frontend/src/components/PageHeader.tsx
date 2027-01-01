import { Flex, Typography } from 'antd';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  subtitle: string;
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: Props) {
  return (
    <Flex wrap justify="space-between" align="start" gap="middle" style={{ marginBottom: 24 }}>
      {/* React moves this into the document head. */}
      <title>{`${title} | Duck Store Platform`}</title>
      <div>
        <Typography.Title level={1} style={{ margin: 0, fontSize: 20 }}>
          {title}
        </Typography.Title>
        <Typography.Text type="secondary">{subtitle}</Typography.Text>
      </div>
      {action}
    </Flex>
  );
}
