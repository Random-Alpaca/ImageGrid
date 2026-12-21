import type { ButtonHTMLAttributes, ReactNode } from "react";

/** One portfolio per line, so names may contain spaces and commas. */
export const parsePortfolios = (text: string): string[] =>
  text.split("\n").map((name) => name.trim()).filter(Boolean);

export const inputClass =
  "w-full rounded-xl border border-white/14 bg-white/5 px-4 py-3 text-white placeholder:text-white/35 outline-none transition focus:border-white/40";

interface SectionProps {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

export function Section({ title, description, children }: SectionProps) {
  return (
    <section className="mb-8 rounded-2xl border border-white/12 bg-white/3 p-5 md:p-6">
      <h2 className="text-lg">{title}</h2>
      {description && <p className="mt-1 text-sm text-white/50">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function PrimaryButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black transition hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 ${className}`}
      {...props}
    />
  );
}

export function SecondaryButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={`flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm transition hover:bg-white/8 disabled:opacity-50 ${className}`}
      {...props}
    />
  );
}

export function Code({ children }: { children: ReactNode }) {
  return <code className="rounded bg-white/8 px-1.5 py-0.5">{children}</code>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return children ? <p className="mt-3 text-sm text-[#f0a3a3]">{children}</p> : null;
}
