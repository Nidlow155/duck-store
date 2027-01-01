import { Button, Space, Typography } from 'antd';
import { useState } from 'react';
import { LoginForm } from './LoginForm';
import { useLogOut, useSession } from './useSession';

export function AccountMenu() {
  const user = useSession();
  const logOut = useLogOut();
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  return (
    <>
      {user && (
        <Space>
          <Typography.Text>
            {user.username} ({user.role})
          </Typography.Text>
          <Button loading={logOut.isPending} onClick={() => logOut.mutate()}>
            Log Out
          </Button>
        </Space>
      )}
      {user === null && <Button onClick={() => setIsLoginOpen(true)}>Log In</Button>}
      <LoginForm open={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </>
  );
}
