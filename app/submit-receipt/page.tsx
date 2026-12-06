
import ReceiptUploadForm from './receipt-upload-form';

export default async function SubmitReceiptPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const token = params.token || '';

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      background: '#f4f7f5',
      fontFamily: 'Arial, sans-serif',
    }}>
      <ReceiptUploadForm token={token} />
    </main>
  );
}
