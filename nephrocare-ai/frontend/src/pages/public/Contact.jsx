import { useState } from "react";
import { Mail, PhoneCall } from "lucide-react";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { SUPPORT_EMAIL } from "../../utils/constants";
import { isEmail } from "../../utils/validators";

export default function Contact() {
  const [v, setV] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const set = (e) => setV({ ...v, [e.target.name]: e.target.value });

  // No server-side inbox is configured, so the form opens the visitor's email app with the message filled in.
  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (v.name.trim().length < 2) errs.name = "Enter your name";
    if (!isEmail(v.email)) errs.email = "Enter a valid email";
    if (v.message.trim().length < 10) errs.message = "Message must be at least 10 characters";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const body = `${v.message}\n\n— ${v.name} (${v.email})`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("NephroCare AI enquiry")}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <PageHeader title="Contact us" subtitle="Questions about the project or the platform? Send us a message." />
      <div className="grid gap-8 md:grid-cols-5">
        <form onSubmit={submit} noValidate className="space-y-4 md:col-span-3">
          <Input label="Your name" name="name" value={v.name} onChange={set} error={errors.name} required />
          <Input label="Email" name="email" type="email" value={v.email} onChange={set} error={errors.email} required />
          <Input label="Message" name="message" as="textarea" rows={5} value={v.message} onChange={set} error={errors.message} required />
          <Button type="submit" icon={Mail}>Open in email app</Button>
        </form>
        <aside className="space-y-4 md:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-surface p-5 text-sm"><p className="font-medium text-slate-900">Email</p><p className="text-slate-600">{SUPPORT_EMAIL}</p></div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
            <p className="flex items-center gap-2 font-medium"><PhoneCall size={16} /> Medical emergency</p>
            <p className="mt-1">Do not use this form. Call <a href="tel:112" className="font-medium underline">112</a> immediately.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
