"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { useFormStatus } from "react-dom";

export default function SubmitButton({
  children,
  pendingText,
  disabled,
  type = "submit",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { pendingText?: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button {...props} type={type} disabled={disabled || pending}>
      {pending ? (pendingText ?? children) : children}
    </button>
  );
}
