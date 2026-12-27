import React from "react";
import { NavLink } from "react-router-dom";
import { Cloud, GitCompareArrows, BookOpen, Calculator, Bookmark } from "lucide-react";

const navItems = [
  { to: "/", label: "Advisor", icon: Calculator },
  { to: "/compare", label: "Compare", icon: GitCompareArrows },
  { to: "/saved", label: "Saved", icon: Bookmark },
  { to: "/how-we-decide", label: "How we decide", icon: BookOpen },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-900">CloudWise</div>
            <div className="text-[11px] font-medium text-slate-500">
              ABES Cloud Rate Card &amp; Advisor
            </div>
          </div>
        </NavLink>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
