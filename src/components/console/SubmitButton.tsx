"use client";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/shadcn/button";

/** Submit button for a server-action form: shows a spinner and blocks double submits while the action runs. */
export function SubmitButton({ children, pendingText, ...props }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending} {...props}>
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
