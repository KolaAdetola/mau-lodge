"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/admin/auth";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Wraps a Server Action in a form with the three states every admin write needs:
 * a busy button while it runs, a clear error if it fails, and a confirmation when it works.
 */
export function ActionForm({
  action,
  children,
  submit = "Save",
  pending = "Saving…",
  confirm,
  variant = "primary",
  className = "",
  resetOnSuccess = false,
  inline = false,
}: {
  action: Action;
  children?: ReactNode;
  submit?: string;
  pending?: string;
  /** If set, the caretaker must confirm this question before the action runs. */
  confirm?: string;
  variant?: "primary" | "plain" | "danger";
  className?: string;
  resetOnSuccess?: boolean;
  /** Button sits beside the fields instead of below them. */
  inline?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  const button = variant === "primary" ? "a-btn a-btn-primary" : variant === "danger" ? "a-btn a-btn-danger" : "a-btn";

  return (
    <form
      ref={ref}
      action={formAction}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={className}
    >
      <div className={inline ? "flex flex-wrap items-end gap-2.5" : "flex flex-col gap-3.5"}>
        {children}
        <div>
          <button type="submit" disabled={isPending} className={button}>
            {isPending ? pending : submit}
          </button>
        </div>
      </div>
      {state && (
        <p
          role={state.ok ? "status" : "alert"}
          className={`m-0 mt-2.5 rounded-[10px] px-3 py-2 text-sm ${state.ok ? "bg-[#e3f4ea] text-[#14613a]" : "bg-danger-bg text-danger"}`}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
