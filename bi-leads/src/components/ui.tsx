// Small shared pieces: page header, tag chip, stage badge, error banner, modal.
import type { ReactNode } from "react";
import type { Stage, Tag } from "../types";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function TagChip({ tag, onClick, active = true }: { tag: Tag; onClick?: () => void; active?: boolean }) {
  const style = active ? { backgroundColor: tag.colour + "22", color: tag.colour, borderColor: tag.colour + "55" } : undefined;
  const cls = "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium " + (active ? "" : "border-slate-200 bg-white text-slate-400");
  return onClick ? (
    <button type="button" onClick={onClick} style={style} className={cls + " hover:opacity-80"}>{tag.name}</button>
  ) : (
    <span style={style} className={cls}>{tag.name}</span>
  );
}

const STAGE_STYLE: Record<Stage, string> = {
  New: "bg-blue-50 text-blue-700",
  Won: "bg-green-50 text-green-700",
  Dropped: "bg-slate-100 text-slate-600",
};
export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={"rounded-full px-2 py-0.5 text-xs font-semibold " + STAGE_STYLE[stage]}>{stage}</span>;
}

export function ErrorBanner({ message, onClose }: { message: string; onClose?: () => void }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      <span>{message}</span>
      {onClose && <button onClick={onClose} className="font-bold" aria-label="Dismiss">×</button>}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">{children}</div>;
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="text-2xl leading-none text-slate-400 hover:text-slate-700" aria-label="Close">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}
