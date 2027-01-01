import { Button } from 'antd';
import { PageHeader } from '../components/PageHeader';

export function StorePage() {
  return (
    <>
      <PageHeader
        title="Store"
        subtitle="Orders are placed through the API. Use its documentation to try one."
      />
      <Button type="primary" href="/api/docs/">
        Open the API documentation
      </Button>
    </>
  );
}
