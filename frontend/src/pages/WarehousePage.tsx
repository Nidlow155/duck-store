import { PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card } from 'antd';
import { useState } from 'react';
import type { Duck } from '../api/ducks';
import { PageHeader } from '../components/PageHeader';
import { DuckForm } from '../features/ducks/DuckForm';
import { DuckTable } from '../features/ducks/DuckTable';
import { useDeleteDuck, useDucks } from '../features/ducks/useDucks';

type OpenForm = { duck?: Duck };

export function WarehousePage() {
  const { data: ducks, error, isPending, refetch } = useDucks();
  const deleteDuck = useDeleteDuck();
  const { modal, message } = App.useApp();
  const [form, setForm] = useState<OpenForm | null>(null);

  function confirmDelete(duck: Duck) {
    modal.confirm({
      title: 'Delete this duck?',
      content: `Duck ${duck.id} (${duck.color}, ${duck.size}) will be removed from the inventory.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: () =>
        deleteDuck.mutateAsync(duck.id).catch((error: Error) => {
          message.error(error.message);
        }),
    });
  }

  return (
    <>
      <PageHeader
        title="Duck Warehouse"
        subtitle="Manage your rubber duck inventory."
        action={
          <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setForm({})}>
            Add Duck
          </Button>
        }
      />

      <Card title="Duck Inventory">
        {error && !ducks ? (
          <Alert
            type="error"
            showIcon
            title="Could not load the ducks"
            description={error.message}
            action={<Button onClick={() => refetch()}>Try again</Button>}
          />
        ) : (
          <DuckTable
            ducks={ducks}
            loading={isPending}
            onEdit={(duck) => setForm({ duck })}
            onDelete={confirmDelete}
          />
        )}
      </Card>

      {form && <DuckForm duck={form.duck} onClose={() => setForm(null)} />}
    </>
  );
}
