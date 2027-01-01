import { Alert, Form, Input, InputNumber, Modal, Select } from 'antd';
import { COLORS, SIZES, type Duck, type DuckChanges, type NewDuck } from '../../api/ducks';
import { useCreateDuck, useUpdateDuck } from './useDucks';

const FORM_ID = 'duck-form';
const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

interface Props {
  open: boolean;
  /** The duck to edit. Leave out to add a new one. */
  duck?: Duck;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function DuckForm({ open, duck, onClose, onSaved }: Props) {
  const createDuck = useCreateDuck();
  const updateDuck = useUpdateDuck();
  const isEditing = duck !== undefined;
  const error = createDuck.error ?? updateDuck.error;

  function handleFinish(values: NewDuck) {
    if (!duck) {
      createDuck.mutate(values, {
        onSuccess: ({ id, quantity }) => {
          onClose();
          onSaved(`Duck ${id} saved. Its quantity is now ${quantity.toLocaleString('en-US')}`);
        },
      });
      return;
    }

    // Only send what changed, so a price edit cannot undo stock sold in the meantime.
    const changes: DuckChanges = {};
    if (values.price !== duck.price) changes.price = values.price;
    if (values.quantity !== duck.quantity) changes.quantity = values.quantity;
    if (Object.keys(changes).length === 0) return onClose();
    updateDuck.mutate(
      { id: duck.id, changes },
      {
        onSuccess: () => {
          onClose();
          onSaved(`Duck ${duck.id} updated`);
        },
      },
    );
  }

  return (
    <Modal
      open={open}
      title={isEditing ? 'Edit Duck' : 'Add Duck'}
      okText={isEditing ? 'Save Changes' : 'Add Duck'}
      okButtonProps={{ htmlType: 'submit', form: FORM_ID }}
      confirmLoading={createDuck.isPending || updateDuck.isPending}
      onCancel={onClose}
      afterClose={() => {
        createDuck.reset();
        updateDuck.reset();
      }}
      destroyOnHidden
    >
      <Form<NewDuck>
        id={FORM_ID}
        layout="vertical"
        requiredMark={false}
        initialValues={duck}
        onFinish={handleFinish}
      >
        <Form.Item name="color" label="Color" rules={[{ required: true, message: 'Select a color' }]}>
          {isEditing ? (
            <Input readOnly variant="filled" />
          ) : (
            <Select autoFocus placeholder="Select a color" options={toOptions(COLORS)} />
          )}
        </Form.Item>
        <Form.Item name="size" label="Size" rules={[{ required: true, message: 'Select a size' }]}>
          {isEditing ? (
            <Input readOnly variant="filled" />
          ) : (
            <Select placeholder="Select a size" options={toOptions(SIZES)} />
          )}
        </Form.Item>
        <Form.Item name="price" label="Price (USD)" rules={[{ required: true, message: 'Enter a price' }]}>
          <InputNumber
            autoFocus={isEditing}
            min={0.01}
            max={999_999.99}
            precision={2}
            style={{ width: '100%' }}
          />
        </Form.Item>
        <Form.Item name="quantity" label="Quantity" rules={[{ required: true, message: 'Enter a quantity' }]}>
          <InputNumber
            min={isEditing ? 0 : 1}
            max={2_147_483_647}
            precision={0}
            style={{ width: '100%' }}
          />
        </Form.Item>
        {error && <Alert type="error" showIcon role="alert" title={error.message} />}
      </Form>
    </Modal>
  );
}
