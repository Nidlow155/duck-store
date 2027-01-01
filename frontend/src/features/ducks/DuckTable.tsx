import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { Button, Space, Table, type TableColumnsType } from 'antd';
import { SIZES, type Duck } from '../../api/ducks';
import styles from './DuckTable.module.css';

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
    { title: 'ID', dataIndex: 'id', sorter: (a, b) => a.id - b.id },
    { title: 'Color', dataIndex: 'color', sorter: (a, b) => a.color.localeCompare(b.color) },
    {
      title: 'Size',
      dataIndex: 'size',
      // SIZES runs from largest to smallest, so this sorts by actual size, not by name.
      sorter: (a, b) => SIZES.indexOf(b.size) - SIZES.indexOf(a.size),
    },
    {
      title: 'Price (USD)',
      dataIndex: 'price',
      sorter: (a, b) => a.price - b.price,
      render: (price: number) => currency.format(price),
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      sorter: (a, b) => a.quantity - b.quantity,
      defaultSortOrder: 'descend',
      render: (quantity: number) => integer.format(quantity),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, duck) => (
        <Space className={styles.actions}>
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
      // Ends with ascending again, so clicking never turns sorting off.
      sortDirections={['ascend', 'descend', 'ascend']}
      scroll={{ x: 'max-content' }}
    />
  );
}
