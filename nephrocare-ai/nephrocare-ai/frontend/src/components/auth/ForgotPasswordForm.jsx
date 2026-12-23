import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import * as authService from "../../services/authService";
import { getErrorMessage } from "../../services/api";
import { isEmail } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";
import ErrorMessage from "../common/ErrorMessage";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState(null);
  const [fieldError, setFieldError] = useState(null);
  const [sent, setSent] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!isEmail(email)) return setFieldError("Enter a valid email address");
    setFieldError(null);
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email.trim());
      setSent(res.message);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-medium text-slate-900">Check your email</h1>
        <p className="text-sm text-slate-600">{sent}</p>
        <Link to="/login"><Button variant="secondary">Back to login</Button></Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <h1 className="text-2xl font-medium text-slate-900">Forgot your password?</h1>
        <p className="mt-1 text-sm text-slate-500">Enter your email and we'll send you a reset link.</p>
      </div>
      <ErrorMessage message={error} />
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={fieldError} required />
      <Button type="submit" loading={loading} icon={Mail} className="w-full">Send reset link</Button>
      <p className="text-center text-sm"><Link to="/login" className="text-brand-600 hover:underline">Back to login</Link></p>
    </form>
  );
}
