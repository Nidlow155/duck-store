import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Space, Table, type TableColumnsType } from 'antd';
import type { Duck } from '../../api/ducks';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const integer = new Intl.NumberFormat('en-US');

interface Props {
  ducks?: Duck[];
  loading: boolean;
  onEdit: (duck: Duck) => void;
  /** Leave out when the user may not delete. */
  onDelete?: (duck: Duck) => void;
}

export function DuckTable({ ducks, loading, onEdit, onDelete }: Props) {
  const columns: TableColumnsType<Duck> = [
    { title: 'ID', dataIndex: 'id' },
    { title: 'Color', dataIndex: 'color' },
    { title: 'Size', dataIndex: 'size' },
    {
      title: 'Price (USD)',
      dataIndex: 'price',
      align: 'right',
      render: (price: number) => currency.format(price),
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      align: 'right',
      render: (quantity: number) => integer.format(quantity),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'center',
      render: (_, duck) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EditOutlined aria-hidden />}
            aria-label={`Edit duck ${duck.id}`}
            onClick={() => onEdit(duck)}
          >
            Edit
          </Button>
          {onDelete && (
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined aria-hidden />}
              aria-label={`Delete duck ${duck.id}`}
              onClick={() => onDelete(duck)}
            >
              Delete
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Table
      aria-label="Duck inventory"
      rowKey="id"
      columns={columns}
      dataSource={ducks}
      loading={loading}
      pagination={false}
      scroll={{ x: 'max-content' }}
    />
  );
}
