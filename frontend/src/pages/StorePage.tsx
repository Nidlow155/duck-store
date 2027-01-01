import { PageHeader } from '../components/PageHeader';

export function StorePage() {
  return (
    <PageHeader
      title="Store"
      subtitle="The Store module is available through the API only. Send orders to POST /api/orders."
    />
  );
}
