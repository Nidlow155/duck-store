import { Alert, Form, Input, InputNumber, Modal, Select } from 'antd';
import {
  COLORS,
  MAX_PRICE,
  MAX_QUANTITY,
  SIZES,
  type Duck,
  type NewDuck,
} from '../../api/ducks';
import styles from './DuckForm.module.css';
import {
  describeAddedDuck,
  formatNumber,
  getDuckChanges,
  hasWholeCents,
} from './duck-form.utils';
import { useCreateDuck, useUpdateDuck } from './useDucks';

const FORM_ID = 'duck-form';
const REQUIRED_FIELDS = ['color', 'size', 'price', 'quantity'] as const;
const toOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/**
 * Ant Design's min, max and precision settings silently change what was typed, so the form
 * uses validation rules instead. The length limit is longer than any valid value, because
 * cutting a number short could turn it into a different valid one.
 */
const numberInputProps = {
  maxLength: 12,
  controls: false,
  keyboard: false,
  className: styles.numberInput,
};

async function checkWholeCents(_rule: unknown, price: number) {
  if (!hasWholeCents(price)) throw new Error('Use at most 2 decimal places');
}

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
  const minQuantity = isEditing ? 0 : 1;
  const [form] = Form.useForm<NewDuck>();
  const values = Form.useWatch([], form);
  const isComplete = REQUIRED_FIELDS.every((field) => values?.[field] != null);
  const error = createDuck.error ?? updateDuck.error;

  function handleFinish(values: NewDuck) {
    if (!duck) {
      createDuck.mutate(values, {
        onSuccess: ({ result, created }) => {
          onClose();
          onSaved(describeAddedDuck(result, values.quantity, created));
        },
      });
      return;
    }

    const changes = getDuckChanges(duck, values);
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
      okButtonProps={{ htmlType: 'submit', form: FORM_ID, disabled: !isComplete }}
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
        form={form}
        layout="vertical"
        initialValues={duck}
        onFinish={handleFinish}
      >
        <Form.Item name="color" label="Color" required={!isEditing}>
          {isEditing ? (
            <Input readOnly variant="filled" />
          ) : (
            <Select autoFocus placeholder="Select a color" options={toOptions(COLORS)} />
          )}
        </Form.Item>
        <Form.Item name="size" label="Size" required={!isEditing}>
          {isEditing ? (
            <Input readOnly variant="filled" />
          ) : (
            <Select placeholder="Select a size" options={toOptions(SIZES)} />
          )}
        </Form.Item>
        <Form.Item
          name="price"
          label="Price (USD)"
          validateTrigger="onBlur"
          validateFirst
          rules={[
            { required: true, message: 'Enter a price' },
            {
              type: 'number',
              min: 0.01,
              max: MAX_PRICE,
              message: `Enter a price from 0.01 to ${formatNumber(MAX_PRICE)}`,
            },
            { validator: checkWholeCents },
          ]}
        >
          <InputNumber {...numberInputProps} inputMode="decimal" autoFocus={isEditing} />
        </Form.Item>
        <Form.Item
          name="quantity"
          label="Quantity"
          validateTrigger="onBlur"
          validateFirst
          rules={[
            { required: true, message: 'Enter a quantity' },
            {
              type: 'integer',
              min: minQuantity,
              max: MAX_QUANTITY,
              message: `Enter a whole number from ${minQuantity} to ${formatNumber(MAX_QUANTITY)}`,
            },
          ]}
        >
          <InputNumber {...numberInputProps} inputMode="numeric" />
        </Form.Item>
        {error && <Alert type="error" showIcon role="alert" title={error.message} />}
      </Form>
    </Modal>
  );
}
