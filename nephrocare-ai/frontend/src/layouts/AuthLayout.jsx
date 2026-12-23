import { Link, Outlet } from "react-router-dom";
import { motion } from "framer-motion";
import { Brand } from "../components/common/Navbar";
import ThemeToggle from "../components/common/ThemeToggle";
import ExampleSlip from "../components/common/ExampleSlip";
import PageTransition from "../components/common/PageTransition";

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="hidden border-r border-slate-200 bg-paper p-12 lg:flex lg:flex-col lg:justify-between">
        <Brand />
        <div className="max-w-md">
          <motion.h2 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-5xl leading-[1.05] tracking-[-0.03em] text-slate-900">
            Your numbers, in order.
          </motion.h2>
          <ExampleSlip className="mt-10" />
        </div>
        <p className="text-xs text-slate-500">Screening estimates only. Not a medical diagnosis</p>
      </div>

      <div className="relative flex flex-col justify-center bg-slate-50 px-4 py-10 sm:px-10">
        <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
        <div className="mx-auto w-full max-w-md">
          <Brand className="mb-8 lg:hidden" />
          <PageTransition>
            <div className="rounded-xl border border-slate-200 bg-surface p-6 sm:p-8">
              <Outlet />
            </div>
          </PageTransition>
          <p className="mt-6 text-center text-xs text-slate-500"><Link to="/" className="hover:text-slate-900">Back to home</Link></p>
        </div>
      </div>
    </div>
  );
}
