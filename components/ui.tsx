"use client";
import clsx from "clsx";

export function Card({ className, ...p }: any) {
  return <div className={clsx("rounded-2xl border border-white/10 bg-white/5 backdrop-blur p-4", className)} {...p} />;
}
export function Button({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={clsx(
        "inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-sm",
        "hover:bg-white/15 active:scale-[.99] disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
      {...p}
    />
  );
}
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-lg bg-black/30 border border-white/15 px-3 py-2 text-sm placeholder-white/40",
        "focus:outline-none focus:ring-2 focus:ring-white/20",
        props.className
      )}
    />
  );
}
export function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white/15 text-xs">{n}</span>
        <h2 className="text-base font-medium">{title}</h2>
      </div>
      {children}
    </Card>
  );
}
