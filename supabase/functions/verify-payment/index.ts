// The confirmation page calls this with ?reference=... in case the webhook is slow.
import { corsHeaders, json } from "../_shared/cors.ts";
import { finalizePayment } from "../_shared/finalize.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const { reference } = await req.json().catch(() => ({}));
  if (!reference || typeof reference !== "string") return json({ error: "Missing reference" }, 400);
  try {
    const result = await finalizePayment(reference);
    return json(result);
  } catch (e) {
    console.error(e);
    return json({ error: "Couldn't check the payment yet. Refresh in a moment." }, 502);
  }
});
