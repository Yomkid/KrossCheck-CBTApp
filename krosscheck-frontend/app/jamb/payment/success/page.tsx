"use client";

import { useEffect, useState } from "react";
import apiClient from "@/lib/api/client";

export default function PaymentSuccessPage({ searchParams }: any) {
  const reference = searchParams.reference;
  const [status, setStatus] = useState("Checking payment...");
  const [pinData, setPinData] = useState<any>(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      const res = await apiClient.get(`/api/jamb/transaction/${reference}`);

      if (res.status === "VENDED") {
        setPinData(res);
        setStatus("PIN Ready");
        clearInterval(interval);
      } else if (res.status === "FAILED") {
        setStatus("Transaction Failed");
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  if (pinData) {
    return (
      <div className="p-6">
        <h1 className="text-xl font-bold">Your JAMB PIN</h1>

        <p><strong>PIN:</strong> {pinData.pin}</p>
        <p><strong>Serial:</strong> {pinData.serial}</p>

        <a href="/jamb/history" className="text-blue-600 underline mt-4 block">
          View in History
        </a>
      </div>
    );
  }

  return <div className="p-6">{status}</div>;
}
