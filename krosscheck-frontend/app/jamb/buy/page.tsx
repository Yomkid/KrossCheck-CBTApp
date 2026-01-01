"use client";

import { useState } from "react";
import apiClient from "@/lib/api/client";

export default function BuyJambPinPage() {
  const [profileCode, setProfileCode] = useState("");
  const [variationCode, setVariationCode] = useState("UTME");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);

  async function handleSubmit(e: any) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await apiClient.post("/api/jamb/initiate", {
        profileCode,
        variationCode,
        phone,
      });

      setPaymentData(res);
    } catch (err) {
      alert("Error initiating transaction");
    }

    setLoading(false);
  }

  if (paymentData) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold">Payment Summary</h2>

        <p>Amount: ₦{paymentData.amount}</p>
        <p>Reference: {paymentData.reference}</p>

        <button
          className="bg-green-600 text-white px-4 py-2 mt-4 rounded"
          onClick={() => {
            window.location.href = paymentData.paymentUrl;
          }}
        >
          Pay Now
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">Buy JAMB PIN</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          className="border p-2 w-full"
          placeholder="Profile Code"
          value={profileCode}
          onChange={(e) => setProfileCode(e.target.value)}
        />

        <select
          className="border p-2 w-full"
          value={variationCode}
          onChange={(e) => setVariationCode(e.target.value)}
        >
          <option value="UTME">UTME</option>
          <option value="DE">DE</option>
        </select>

        <input
          className="border p-2 w-full"
          placeholder="Phone Number"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />

        <button
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          {loading ? "Processing..." : "Continue"}
        </button>
      </form>
    </div>
  );
}
