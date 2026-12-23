import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Menu, PhoneCall, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { initials } from "../../utils/formatters";
import { cn } from "../../utils/cn";
import { Brand } from "./Navbar";
import ThemeToggle from "./ThemeToggle";
import PageTransition from "./PageTransition";

function NavItems({ items, onNavigate, groupId }) {
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Sidebar">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn("group relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors", isActive ? "text-slate-900" : "text-slate-600 hover:text-slate-900")
          }
        >
          {({ isActive }) => (
            <>
              {isActive ? (
                <motion.span
                  layoutId={`nav-pill-${groupId}`}
                  className="absolute inset-0 rounded-md border border-slate-200 bg-slate-100"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                />
              ) : (
                <span className="absolute inset-0 rounded-md bg-slate-100/70 opacity-0 transition-opacity group-hover:opacity-100" />
              )}
              <Icon size={18} aria-hidden className="relative text-slate-500" />
              <span className="relative">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarBody({ items, roleLabel, onNavigate, groupId = "d" }) {
  const { user, logout } = useAuth();
  const { success } = useNotifications();
  const navigate = useNavigate();
  const handleLogout = async () => {
    await logout();
    success("Signed out");
    navigate("/login", { replace: true });
  };
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-5 py-4"><Brand /></div>
      <NavItems items={items} onNavigate={onNavigate} groupId={groupId} />
      {roleLabel === "Patient" && (
        <a href="tel:112" className="mx-3 mb-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100">
          <PhoneCall size={16} aria-hidden />
          Emergency: 112
        </a>
      )}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-slate-300 bg-slate-100 text-xs font-medium text-slate-700">{initials(user?.full_name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">{user?.full_name}</p>
            <p className="text-xs text-slate-500">{roleLabel}</p>
          </div>
          <button onClick={handleLogout} aria-label="Log out" title="Log out" className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Shared dashboard frame (sidebar + mobile drawer + content outlet) used by the three role layouts. */
export function DashboardShell({ items, roleLabel }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-surface lg:block">
        <SidebarBody items={items} roleLabel={roleLabel} groupId="d" />
      </aside>

      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-surface px-4 py-3 lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"><Menu /></button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              className="absolute inset-0 bg-black/50"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)} aria-hidden
            />
            <motion.aside
              className="absolute inset-y-0 left-0 w-72 bg-surface"
              initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            >
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"><X size={18} /></button>
              <SidebarBody items={items} roleLabel={roleLabel} onNavigate={() => setOpen(false)} groupId="m" />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="lg:pl-64">
        <div className="hidden items-center justify-end gap-2 px-6 pt-4 lg:flex"><ThemeToggle /></div>
        <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:pb-8 lg:pt-4">
          <PageTransition><Outlet /></PageTransition>
        </div>
      </main>
    </div>
  );
}

export default SidebarBody;
