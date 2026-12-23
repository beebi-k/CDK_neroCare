import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Activity, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import useAuth from "../../hooks/useAuth";
import { ROLE_HOME } from "../../utils/constants";
import { cn } from "../../utils/cn";
import Button from "../ui/Button";
import ThemeToggle from "./ThemeToggle";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
  { to: "/services", label: "Services" },
  { to: "/contact", label: "Contact" },
];

export function Brand({ className = "" }) {
  return (
    <Link to="/" className={cn("group flex items-center gap-2 font-medium text-slate-900", className)}>
      <Activity size={20} className="text-brand-600" aria-hidden />
      <span className="text-[17px] tracking-tight">NephroCare <span className="font-mono text-xs text-slate-500">AI</span></span>
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated } = useAuth();
  const link = ({ isActive }) =>
    cn("rounded-lg px-3 py-2 text-sm font-medium transition-colors", isActive ? "text-slate-900 underline decoration-brand-600 decoration-2 underline-offset-8" : "text-slate-600 hover:text-slate-900");

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-paper">
      <nav className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3" aria-label="Main">
        <Brand />
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={link}>{l.label}</NavLink>)}
        </div>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {isAuthenticated ? (
            <Link to={ROLE_HOME[user.role]}><Button size="sm">Go to dashboard</Button></Link>
          ) : (
            <>
              <Link to="/login"><Button variant="ghost" size="sm">Log in</Button></Link>
              <Link to="/register"><Button size="sm">Get started</Button></Link>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden md:hidden"
          >
            <div className="space-y-1 border-t border-slate-100 px-4 pb-4 pt-2">
              {LINKS.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={link} onClick={() => setOpen(false)}>{l.label}</NavLink>)}
              <div className="flex gap-2 pt-2">
                {isAuthenticated ? (
                  <Link to={ROLE_HOME[user.role]} className="flex-1"><Button className="w-full">Dashboard</Button></Link>
                ) : (
                  <>
                    <Link to="/login" className="flex-1"><Button variant="secondary" className="w-full">Log in</Button></Link>
                    <Link to="/register" className="flex-1"><Button className="w-full">Register</Button></Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
