import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import Button from "../../components/ui/Button";
import ExampleSlip from "../../components/common/ExampleSlip";

const ease = [0.22, 1, 0.36, 1];
const rise = (i) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.45, ease, delay: i * 0.06 } });

const MAIN = [
  { n: "01", title: "Keep your lab values in one place", text: "Creatinine, eGFR, urea, potassium, blood pressure. Each entry is plotted against the typical range, and eGFR is calculated for you when you leave it blank." },
  { n: "02", title: "Get a screening estimate you can question", text: "A model trained on routine lab values returns a probability and the factors that moved it. It is a screening aid. It never says you are fine, and it never diagnoses." },
  { n: "03", title: "Book a nephrologist who has been checked", text: "Doctors are verified by an administrator before they appear. You choose which records a doctor can see, and you can withdraw that at any time." },
];
const ALSO = [
  "Nearby kidney-care centres, with dialysis shown only where it has been verified",
  "Emergency guidance written as fixed safety rules, with 112 one tap away",
  "An assistant for lab terms and reports, in English, Hindi and Telugu",
];

export default function Home() {
  return (
    <>
      <section className="mx-auto grid max-w-[1200px] items-center gap-14 px-4 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <motion.p {...rise(0)} className="eyebrow">KIDNEY MARKER TRACKING</motion.p>
          <motion.h1 {...rise(1)} className="mt-4 font-serif text-[2.75rem] leading-[1.02] tracking-[-0.03em] text-slate-900 sm:text-6xl lg:text-7xl">
            Watch your kidney markers. Catch the change early.
          </motion.h1>
          <motion.p {...rise(2)} className="mt-6 max-w-lg text-lg text-slate-600">
            Log creatinine, eGFR and blood pressure after each test, see the trend against typical ranges, and take it to a nephrologist with the numbers in hand.
          </motion.p>
          <motion.div {...rise(3)} className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register"><Button size="lg" className="group">Create an account <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" /></Button></Link>
            <Link to="/login"><Button size="lg" variant="ghost">Log in</Button></Link>
          </motion.div>
          <motion.p {...rise(4)} className="mt-6 text-sm text-slate-500">Screening estimates only. Not a diagnosis. In an emergency call 112</motion.p>
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.15 }}>
          <ExampleSlip />
        </motion.div>
      </section>

      <section className="border-t border-slate-200">
        <div className="mx-auto max-w-[1200px] px-4 py-16">
          <ol className="divide-y divide-slate-200 border-y border-slate-200">
            {MAIN.map((m) => (
              <motion.li key={m.n} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.4, ease }}
                className="grid gap-2 py-7 md:grid-cols-[4rem_1fr_1.4fr] md:gap-8">
                <span className="font-mono text-sm text-slate-500">{m.n}</span>
                <h2 className="text-xl font-medium tracking-tight text-slate-900">{m.title}</h2>
                <p className="text-slate-600">{m.text}</p>
              </motion.li>
            ))}
          </ol>
          <ul className="mt-8 grid gap-3 text-sm text-slate-600 md:grid-cols-3">
            {ALSO.map((t) => <li key={t} className="border-l border-slate-300 pl-4">{t}</li>)}
          </ul>
        </div>
      </section>

      <section className="border-t border-slate-200">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-4 py-14">
          <h2 className="max-w-xl font-serif text-4xl leading-tight tracking-[-0.02em] text-slate-900">Bring your last three lab reports. Five minutes is enough to see the trend.</h2>
          <Link to="/register"><Button size="lg">Create an account</Button></Link>
        </div>
      </section>
    </>
  );
}
