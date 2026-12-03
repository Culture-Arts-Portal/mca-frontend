import client from "./client";

// Payment endpoints (API.md "Payment endpoints", Person 6). Mock only: no real money moves.

// POST /payments/:id/mock-pay -> { id, amount, status: "PAID", invoiceNo, receiptNo, ..., applicationStatus }
export async function mockPay(paymentId) {
  const res = await client.post(`/payments/${paymentId}/mock-pay`, { method: "MOCK" });
  return res.data;
}
