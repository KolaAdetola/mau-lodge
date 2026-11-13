"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Field } from "@/components/ui/Field";
import { StateCard } from "@/components/ui/PageShell";
import { isValidPhone } from "@/lib/checkout";
import { formatDateTime, fromLagosInput, toLagosInput } from "@/lib/format";
import { whatsappHref } from "@/lib/site";
import { getBrowserClient } from "@/lib/supabase/client";

type Values = { name: string; phone: string; school: string; preferred: string };
type Errors = Partial<Record<keyof Values, string>>;

export function InspectionForm({ whatsapp }: { whatsapp: string }) {
  const [values, setValues] = useState<Values>({ name: "", phone: "", school: "", preferred: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ name: string; when: string | null } | null>(null);

  const field = (key: keyof Values) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setValues((v) => ({ ...v, [key]: e.target.value }));
      if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
    },
  });

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found: Errors = {};
    if (values.name.trim().length < 2) found.name = "Enter your name.";
    if (!isValidPhone(values.phone)) found.phone = "Enter an 11-digit phone number, like 08012345678.";
    const preferredIso = fromLagosInput(values.preferred);
    if (!preferredIso) found.preferred = "Choose the day and time you’d like to come.";
    else if (new Date(preferredIso).getTime() < Date.now()) found.preferred = "Choose a time in the future.";
    setErrors(found);
    const firstBad = Object.keys(found)[0];
    if (firstBad) return document.getElementById(firstBad)?.focus();

    const db = getBrowserClient();
    if (!db) return setServerError("We can’t take requests online right now. Please message us on WhatsApp instead.");

    setSending(true);
    setServerError(null);
    // The public may add a request but not read the table back, so no rows are returned here.
    const { error } = await db.from("inspections").insert({
      name: values.name.trim(),
      phone: values.phone.replace(/[\s-]/g, ""),
      school: values.school.trim() || null,
      preferred_at: preferredIso,
    });
    setSending(false);
    if (error) return setServerError("Your request didn’t go through. Check your connection and try again, or message us on WhatsApp.");
    setSent({ name: values.name.trim(), when: preferredIso });
    window.scrollTo({ top: 0 });
  };

  if (sent) {
    const when = sent.when ? formatDateTime(sent.when) : null;
    const message = `Hello, I’m ${sent.name}. I just requested an inspection at Mau Lodge${when ? ` for ${when}` : ""}. Please confirm.`;
    return (
      <StateCard title="Request received" tone="success">
        <p className="m-0">
          Thanks, {sent.name}. The caretaker will call or message you to confirm{when ? ` your visit on ${when}` : " a time"}.
        </p>
        <p className="m-0">Want a faster answer? Send the same request on WhatsApp.</p>
        <div className="flex flex-wrap gap-3">
          <a href={whatsappHref(whatsapp, message)} target="_blank" rel="noopener noreferrer" className="btn bg-wa text-white">
            Send on WhatsApp
          </a>
          <Link href="/#rooms" className="btn btn-outline">See available beds</Link>
        </div>
      </StateCard>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="flex max-w-[640px] flex-col gap-4">
      <Field label="Your name" autoComplete="name" required {...field("name")} />
      <Field label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="08012345678" hint="We’ll call or WhatsApp this number to confirm." required {...field("phone")} />
      <Field label="School" optional autoComplete="organization" {...field("school")} />
      <Field
        label="When would you like to come?"
        type="datetime-local"
        min={toLagosInput(new Date().toISOString())}
        required
        {...field("preferred")}
      />

      {serverError && (
        <p role="alert" className="m-0 rounded-[22px] bg-danger-bg px-[22px] py-4 text-[15px] text-danger">
          {serverError}
        </p>
      )}

      <div className="mt-2">
        <button type="submit" disabled={sending} className="btn btn-ink w-full min-[521px]:w-auto">
          {sending ? "Sending…" : "Request an inspection"}
        </button>
      </div>
    </form>
  );
}
