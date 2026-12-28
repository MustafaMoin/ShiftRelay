export interface CheckoutGrant {
  mode: "stripe_checkout" | "sandbox_local";
  checkoutUrl: string | null;
  planTier: "starter" | "professional" | "enterprise";
  notice: string;
}

const PLAN_PRICES_CENTS: Record<"starter" | "professional", number> = {
  starter: 9900,
  professional: 29900,
};

/**
 * Stripe Checkout adapter (sandbox-safe).
 * Requires STRIPE_SECRET_KEY (sk_test_... for test mode).
 * Zero real financial charges execute when unset.
 */
export async function createPlanCheckout(params: {
  orgId: string;
  planTier: "starter" | "professional" | "enterprise";
  customerEmail: string;
  returnBaseUrl: string;
}): Promise<CheckoutGrant> {
  if (params.planTier === "enterprise") {
    return {
      mode: "sandbox_local",
      checkoutUrl: null,
      planTier: params.planTier,
      notice: "Enterprise plans use custom pilot proposals. Submit inquiry via /#pilot-request.",
    };
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    return {
      mode: "sandbox_local",
      checkoutUrl: null,
      planTier: params.planTier,
      notice: "STRIPE_SECRET_KEY not configured. Plan switched in sandbox mode with zero charge.",
    };
  }

  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(PLAN_PRICES_CENTS[params.planTier]),
    "line_items[0][price_data][recurring][interval]": "month",
    "line_items[0][price_data][product_data][name]": `ShiftRelay AI ${params.planTier.toUpperCase()} (Hypothesis)`,
    customer_email: params.customerEmail,
    success_url: `${params.returnBaseUrl}/admin?billing=success`,
    cancel_url: `${params.returnBaseUrl}/admin?billing=cancelled`,
    "metadata[orgId]": params.orgId,
    "metadata[planTier]": params.planTier,
  });

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });
  if (!res.ok) {
    throw new Error(`Stripe checkout API HTTP ${res.status}`);
  }
  const data = (await res.json()) as { url?: string };
  return {
    mode: "stripe_checkout",
    checkoutUrl: data.url ?? null,
    planTier: params.planTier,
    notice: "Stripe Checkout session created.",
  };
}
