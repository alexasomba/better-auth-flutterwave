"use client";

import { useEffect, useState } from "react";
import type { FlutterwavePlan, FlutterwaveProduct } from "better-auth-flutterwave";
import { authClient } from "@/lib/auth-client";

export default function BillingPage() {
  const { data: session, isPending } = authClient.useSession();
  const [plans, setPlans] = useState<FlutterwavePlan[]>([]);
  const [products, setProducts] = useState<FlutterwaveProduct[]>([]);
  const [txRef, setTxRef] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTxRef(new URLSearchParams(window.location.search).get("tx_ref"));
    void authClient.flutterwave.config().then((result) => {
      if (result.error) {
        setStatus("Configure Flutterwave sandbox credentials to load the catalog.");
        return;
      }
      setPlans(result.data.plans);
      setProducts(result.data.products);
    });
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setStatus("");
    try {
      await action();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function checkout(selection: { plan: string } | { product: string }) {
    const redirectUrl = new URL("/billing/flutterwave/callback", window.location.origin).href;
    const result = await authClient.flutterwave.transaction.initialize({
      ...selection,
      redirectUrl,
    });
    if (result.error) throw new Error(result.error.message);
    if (result.data.kind !== "checkout") return;
    window.location.assign(result.data.url);
  }

  return (
    <main>
      <h1>Flutterwave billing demo</h1>
      {!isPending &&
        (session ? (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const result = await authClient.signOut();
                if (result.error) throw new Error(result.error.message);
              })
            }
          >
            Sign out
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const result = await authClient.signIn.anonymous();
                if (result.error) throw new Error(result.error.message);
              })
            }
          >
            Sign in as guest
          </button>
        ))}
      {session && (
        <>
          {txRef && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const result = await authClient.flutterwave.transaction.verify({ txRef });
                  if (result.error) throw new Error(result.error.message);
                  setStatus(
                    result.data.status === "successful"
                      ? "Payment verified."
                      : "Payment is pending.",
                  );
                })
              }
            >
              Verify payment
            </button>
          )}
          <h2>Plans</h2>
          <ul>
            {plans.map((plan) => (
              <li key={plan.name}>
                {plan.name} · {plan.currency} {plan.amount}{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => checkout({ plan: plan.name }))}
                >
                  Subscribe to {plan.name}
                </button>
              </li>
            ))}
          </ul>
          <h2>Products</h2>
          <ul>
            {products.map((product) => (
              <li key={product.name}>
                {product.name} · {product.currency} {product.price}{" "}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => checkout({ product: product.name }))}
                >
                  Buy {product.name}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p role="status">{status}</p>
    </main>
  );
}
