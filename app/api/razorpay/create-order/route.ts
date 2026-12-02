import { NextResponse } from "next/server";
import { apiError, assertSameOrigin, HttpError } from "@/lib/http";
import { createRazorpayOrder, CreateOrderParams } from "@/lib/razorpay";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const { amount, currency = "INR", receipt } = body as Partial<CreateOrderParams>;

    if (!amount || amount < 100) {
      throw new HttpError(400, "Amount must be at least 100 paise (₹1)");
    }

    if (!receipt) {
      throw new HttpError(400, "Receipt is required");
    }

    const order = await createRazorpayOrder({ amount, currency, receipt });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    return apiError(error);
  }
}