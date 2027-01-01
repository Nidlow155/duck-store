import { Alert, Form, InputNumber, Modal, Select } from 'antd';
import { COLORS, SIZES, type Duck, type DuckChanges, type NewDuck } from '../../api/ducks';
import { useCreateDuck, useUpdateDuck } from './useDucks';

const FORM_ID = 'duck-form';
const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

interface Props {
  /** The duck to edit. Leave out to add a new one. */
  duck?: Duck;
  onClose: () => void;
}

export function DuckForm({ duck, onClose }: Props) {
  const createDuck = useCreateDuck();
  const updateDuck = useUpdateDuck();
  const isEditing = duck !== undefined;
  const error = createDuck.error ?? updateDuck.error;

  function handleFinish(values: NewDuck) {
    if (!duck) {
      createDuck.mutate(values, { onSuccess: onClose });
      return;
    }

    // Only send what changed, so a price edit cannot undo stock sold in the meantime.
    const changes: DuckChanges = {};
    if (values.price !== duck.price) changes.price = values.price;
    if (values.quantity !== duck.quantity) changes.quantity = values.quantity;
    if (Object.keys(changes).length === 0) return onClose();
    updateDuck.mutate({ id: duck.id, changes }, { onSuccess: onClose });
  }

  return (
    <Modal
      open
      title={isEditing ? 'Edit Duck' : 'Add Duck'}
      okText={isEditing ? 'Save Changes' : 'Add Duck'}
      okButtonProps={{ htmlType: 'submit', form: FORM_ID }}
      confirmLoading={createDuck.isPending || updateDuck.isPending}
      onCancel={onClose}
    >
      <Form<NewDuck>
        id={FORM_ID}
        layout="vertical"
        requiredMark={false}
        initialValues={duck}
        onFinish={handleFinish}
      >
        <Form.Item name="color" label="Color" rules={[{ required: true }]}>
          <Select placeholder="Select a color" options={toOptions(COLORS)} disabled={isEditing} />
        </Form.Item>
        <Form.Item name="size" label="Size" rules={[{ required: true }]}>
          <Select placeholder="Select a size" options={toOptions(SIZES)} disabled={isEditing} />
        </Form.Item>
        <Form.Item name="price" label="Price (USD)" rules={[{ required: true }]}>
          <InputNumber min={0.01} max={999_999.99} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="quantity" label="Quantity" rules={[{ required: true }]}>
          <InputNumber
            min={isEditing ? 0 : 1}
            max={2_147_483_647}
            precision={0}
            style={{ width: '100%' }}
          />
        </Form.Item>
        {error && <Alert type="error" showIcon title={error.message} />}
      </Form>
    </Modal>
  );
}
