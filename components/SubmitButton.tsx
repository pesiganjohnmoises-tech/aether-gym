"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Icon from "@/components/Icon";

/** Submit button that shows a pending state while the server action runs. */
export default function SubmitButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="btn-gold mt-7 w-full py-4! disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? (
        "Sending inquiry…"
      ) : (
        <>
          {children} <Icon name="arrow" className="h-4 w-4" />
        </>
      )}
    </button>
  );
}
