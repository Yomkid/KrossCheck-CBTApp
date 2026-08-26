import PaymentCallbackClient from './PaymentCallbackClient';

interface VerifyPaymentPageProps {
  searchParams: Promise<{
    reference?: string;
    trxref?: string;
  }>;
}

export default async function VerifyPaymentPage({
  searchParams,
}: VerifyPaymentPageProps) {
  const params = await searchParams;

  const reference = params.reference || params.trxref || null;

  return <PaymentCallbackClient reference={reference} />;
}