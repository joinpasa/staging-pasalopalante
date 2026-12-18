// Left side menu (slides in on mobile). There is deliberately no top menu.
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

const ITEMS = [
  { to: "/", label: "Dashboard", icon: "▦", end: true },
  { to: "/leads", label: "Leads", icon: "☰" },
  { to: "/broadcasts", label: "Broadcasts", icon: "✉" },
  { to: "/links", label: "Links", icon: "🔗" },
  { to: "/tags", label: "Tags", icon: "◆" },
  { to: "/sources", label: "Sources", icon: "⇲" },
  { to: "/settings", label: "Settings", icon: "⚙" },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen md:flex">
      {/* Mobile-only menu button */}
      <button
        className="fixed left-3 top-3 z-30 rounded-lg border border-slate-300 bg-white px-3 py-2 text-lg shadow md:hidden"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
      >
        ☰
      </button>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 md:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={
          "fixed inset-y-0 left-0 z-40 w-60 transform border-r border-slate-200 bg-white p-4 transition-transform md:sticky md:top-0 md:h-screen md:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        <div className="mb-6 px-2">
          <div className="text-lg font-bold text-slate-900">BI Leads</div>
          <div className="text-xs text-slate-500">Branding Innovations</div>
        </div>
        <nav className="space-y-1">
          {ITEMS.map((i) => (
            <NavLink
              key={i.to}
              to={i.to}
              end={i.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium " +
                (isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100")
              }
            >
              <span className="w-4 text-center">{i.icon}</span>
              {i.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-4 pt-16 md:p-8 md:pt-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
