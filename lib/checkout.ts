import type { Plan } from "./types";

// ---------- start-checkout ----------
export type StudentDetails = {
  full_name: string;
  email: string;
  phone: string;
  school: string;
  level: string;
  sponsor_name: string;
  sponsor_phone: string;
};

export type Breakdown = { room_kobo: number; addons_kobo: number; fee_kobo: number; total_kobo: number };

export type StartCheckoutResponse = {
  reference: string;
  access_code: string;
  authorization_url: string;
  hold_expires_at: string;
  plan?: Plan;
  semester?: number;
  session_name?: string;
  breakdown: Breakdown;
};

// ---------- verify-payment ----------
export type VerifiedBooking = {
  status: string;
  plan?: Plan;
  semester?: number;
  bed_number: number;
  subtotal_kobo?: number;
  fee_kobo?: number;
  total_kobo: number;
  paid_at: string | null;
  paystack_reference?: string;
  rooms: { room_number: string; room_types: { name: string } | null } | null;
  students: { full_name: string; email: string } | null;
  sessions: { name: string } | null;
  booking_addons: { addons: { name: string } | null }[] | null;
};

export type VerifyResponse = { status: string; booking?: VerifiedBooking | null };

// ---------- Form validation ----------
export const EMPTY_STUDENT: StudentDetails = {
  full_name: "",
  email: "",
  phone: "",
  school: "",
  level: "",
  sponsor_name: "",
  sponsor_phone: "",
};

/** Nigerian mobile or landline: 0XXXXXXXXXX, 234XXXXXXXXXX or +234XXXXXXXXXX. */
export function isValidPhone(value: string) {
  return /^(0\d{10}|\+?234\d{10})$/.test(value.replace(/[\s-]/g, ""));
}

export function isValidEmail(value: string) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.trim());
}

export type StudentErrors = Partial<Record<keyof StudentDetails, string>>;

export function validateStudent(s: StudentDetails): StudentErrors {
  const errors: StudentErrors = {};
  if (s.full_name.trim().length < 3) errors.full_name = "Enter your full name.";
  if (!isValidEmail(s.email)) errors.email = "Enter a valid email address, like name@example.com.";
  if (!isValidPhone(s.phone)) errors.phone = "Enter an 11-digit phone number, like 08012345678.";
  if (s.sponsor_phone.trim() && !isValidPhone(s.sponsor_phone)) {
    errors.sponsor_phone = "Enter an 11-digit phone number, or leave this empty.";
  }
  return errors;
}

export function cleanStudent(s: StudentDetails): StudentDetails {
  return {
    full_name: s.full_name.trim(),
    email: s.email.trim().toLowerCase(),
    phone: s.phone.replace(/[\s-]/g, ""),
    school: s.school.trim(),
    level: s.level.trim(),
    sponsor_name: s.sponsor_name.trim(),
    sponsor_phone: s.sponsor_phone.replace(/[\s-]/g, ""),
  };
}

export const PLAN_LABEL: Record<Plan, string> = { semester: "One semester", year: "Full year" };

/** "First semester, 2026/2027" or "Full year, 2026/2027". */
export function periodLabel(plan: Plan | undefined, semester: number | undefined, sessionName: string | undefined | null) {
  const period = plan === "year" ? "Full year" : semester === 2 ? "Second semester" : "First semester";
  return sessionName ? `${period}, ${sessionName}` : period;
}
