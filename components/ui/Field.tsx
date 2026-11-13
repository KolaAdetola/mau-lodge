import type { InputHTMLAttributes } from "react";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  optional?: boolean;
};

/** Labelled text input with an inline error message tied to it for screen readers. */
export function Field({ label, name, error, hint, optional, className = "", ...input }: FieldProps) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;

  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-[15px] font-semibold text-ink">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`h-[52px] w-full rounded-[14px] border bg-white px-4 text-[17px] text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted/60 focus:border-sky-deep focus:shadow-[0_0_0_3px_rgba(43,142,224,.18)] ${
          error ? "border-danger" : "border-line"
        }`}
        {...input}
      />
      {error ? (
        <p id={`${name}-error`} role="alert" className="m-0 mt-1.5 text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${name}-hint`} className="m-0 mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
