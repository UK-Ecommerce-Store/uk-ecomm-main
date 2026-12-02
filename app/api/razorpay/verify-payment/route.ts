import { NextResponse } from "next/server";
import { apiError, assertSameOrigin, HttpError } from "@/lib/http";
import { verifyPaymentSignature } from "@/lib/razorpay";

interface VerifyPaymentRequest {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body as Partial<VerifyPaymentRequest>;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      throw new HttpError(400, "Missing required fields: razorpay_order_id, razorpay_payment_id, razorpay_signature");
    }

    const isValid = verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);

    if (!isValid) {
      throw new HttpError(400, "Payment signature verification failed");
    }

    return NextResponse.json({ success: true, verified: true });
  } catch (error) {
    return apiError(error);
  }
}