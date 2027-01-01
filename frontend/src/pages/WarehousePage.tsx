import { PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Typography } from 'antd';
import { useRef, useState } from 'react';
import type { Duck } from '../api/ducks';
import { PageHeader } from '../components/PageHeader';
import { DuckForm } from '../features/ducks/DuckForm';
import { DuckTable } from '../features/ducks/DuckTable';
import { useDeleteDuck, useDucks } from '../features/ducks/useDucks';

export function WarehousePage() {
  const { data: ducks, error, isPending, refetch } = useDucks();
  const deleteDuck = useDeleteDuck();
  const { modal, message } = App.useApp();
  const [form, setForm] = useState<{ open: boolean; duck?: Duck }>({ open: false });
  const headingRef = useRef<HTMLHeadingElement>(null);

  function confirmDelete(duck: Duck) {
    modal.confirm({
      title: 'Delete this duck?',
      content: `Duck ${duck.id} (${duck.color}, ${duck.size}) will be removed from the inventory.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      focusable: { autoFocusButton: 'cancel' },
      onOk: async () => {
        try {
          await deleteDuck.mutateAsync(duck.id);
          message.success(`Duck ${duck.id} deleted`);
          // The button that opened the dialog is gone, so give keyboard focus a new place.
          setTimeout(() => headingRef.current?.focus());
        } catch (error) {
          message.error((error as Error).message);
        }
      },
    });
  }

  return (
    <>
      <PageHeader
        title="Duck Warehouse"
        subtitle="Manage your rubber duck inventory."
        action={
          <Button
            type="primary"
            size="large"
            icon={<PlusOutlined aria-hidden />}
            onClick={() => setForm({ open: true })}
          >
            Add Duck
          </Button>
        }
      />

      <Card
        title={
          <Typography.Title
            ref={headingRef}
            level={2}
            tabIndex={-1}
            style={{ margin: 0, fontSize: 16 }}
          >
            Duck Inventory
          </Typography.Title>
        }
      >
        {error && !ducks ? (
          <Alert
            type="error"
            showIcon
            role="alert"
            title="Could not load the ducks"
            description={error.message}
            action={<Button onClick={() => refetch()}>Try again</Button>}
          />
        ) : (
          <DuckTable
            ducks={ducks}
            loading={isPending}
            onEdit={(duck) => setForm({ open: true, duck })}
            onDelete={confirmDelete}
          />
        )}
      </Card>

      <DuckForm
        {...form}
        onClose={() => setForm({ ...form, open: false })}
        onSaved={(text) => message.success(text, 5)}
      />
    </>
  );
}
