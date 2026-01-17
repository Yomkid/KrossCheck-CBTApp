import apiClient from "@/lib/api/client";

export default async function JambHistoryPage() {
  const transactions = await apiClient.get(`${process.env.NEXT_PUBLIC_API_URL}/jamb/my-pins`);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">JAMB PIN History</h1>

      <div className="space-y-4">
        {transactions.map((t: any) => (
          <div key={t.id} className="border p-4 rounded">
            <p><strong>Profile Code:</strong> {t.profileCode}</p>
            <p><strong>Exam Type:</strong> {t.variationCode}</p>
            <p><strong>PIN:</strong> {t.pin}</p>
            <p><strong>Serial:</strong> {t.serial}</p>
            <p><strong>Date:</strong> {new Date(t.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
