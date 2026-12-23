import { Link } from "react-router-dom";
import { Brand } from "./Navbar";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-paper">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Brand />
          <p className="mt-3 text-sm text-slate-500">
            Kidney-marker tracking, CKD screening estimates and appointments with verified nephrologists
          </p>
        </div>
        <div className="text-sm">
          <h3 className="mb-2 font-medium text-slate-800">Explore</h3>
          <ul className="space-y-1.5 text-slate-500">
            <li><Link className="hover:text-brand-600" to="/about">About</Link></li>
            <li><Link className="hover:text-brand-600" to="/services">Services</Link></li>
            <li><Link className="hover:text-brand-600" to="/contact">Contact</Link></li>
          </ul>
        </div>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Medical emergency? Call 112 (India).</p>
          <p className="mt-1 text-red-700">Results here are screening estimates, not a diagnosis. They do not replace a doctor</p>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center font-mono text-xs text-slate-500">
        © {new Date().getFullYear()} NephroCare AI · Final-year project
      </div>
    </footer>
  );
}
