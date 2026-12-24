"use client";
/** Submit button that asks for confirmation first. Works inside any <form action={serverAction}>. */
export function ConfirmButton({ children, message, className, name, value, formAction }: { children: React.ReactNode; message: string; className?: string; name?: string; value?: string; formAction?: (f: FormData) => void | Promise<void> }) {
  return <button type="submit" name={name} value={value} formAction={formAction} className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>{children}</button>;
}
