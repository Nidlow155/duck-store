import { Alert, Form, Input, Modal } from 'antd';
import { useState } from 'react';
import type { Credentials, User } from '../../api/auth';
import { useLogIn } from './useSession';
import styles from './LoginForm.module.css';

const FORM_ID = 'login-form';

interface Props {
  open: boolean;
  onClose: () => void;
  onLoggedIn?: (user: User) => void;
}

const showDemoAccounts = import.meta.env.DEV || Boolean(import.meta.env.VITE_SHOW_DEMO_ACCOUNTS);

export function LoginForm({ open, onClose, onLoggedIn }: Props) {
  const logIn = useLogIn();
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);

  function handleFinish(credentials: Credentials) {
    logIn.mutate(credentials, {
      onSuccess: (user) => {
        setLoggedInUser(user);
        onClose();
      },
    });
  }

  // Waiting until the dialog has closed lets focus return to the button that opened it first.
  // A dialog opened by onLoggedIn can then hand focus back to that same button.
  function handleClosed() {
    logIn.reset();
    if (loggedInUser) onLoggedIn?.(loggedInUser);
    setLoggedInUser(null);
  }

  return (
    <Modal
      open={open}
      title="Log In"
      okText="Log In"
      okButtonProps={{ htmlType: 'submit', form: FORM_ID }}
      confirmLoading={logIn.isPending}
      onCancel={onClose}
      afterClose={handleClosed}
      destroyOnHidden
    >
      <Form<Credentials>
        id={FORM_ID}
        layout="vertical"
        requiredMark={false}
        onFinish={handleFinish}
      >
        {showDemoAccounts && (
          <Alert
            type="info"
            className={styles.demoAccounts}
            title="Demo accounts"
            description="admin / admin-demo can do everything. staff / staff-demo cannot delete."
          />
        )}
        <Form.Item
          name="username"
          label="Username"
          rules={[{ required: true, message: 'Enter your username' }]}
        >
          <Input autoFocus autoComplete="username" />
        </Form.Item>
        <Form.Item
          name="password"
          label="Password"
          rules={[{ required: true, message: 'Enter your password' }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        {logIn.error && <Alert type="error" showIcon role="alert" title={logIn.error.message} />}
      </Form>
    </Modal>
  );
}
