import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import { ROLE_HOME } from "../../utils/constants";
import { validateLogin } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";
import ErrorMessage from "../common/ErrorMessage";

export default function LoginForm() {
  const { login } = useAuth();
  const { success } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: location.state?.email || "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateLogin(values);
    setErrors(errs);
    setServerError(null);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const user = await login(values.email.trim(), values.password);
      success("Signed in");
      const from = location.state?.from?.pathname;
      const home = ROLE_HOME[user.role];
      // only honour the saved redirect if it belongs to this role's area
      navigate(from && from.startsWith(`/${user.role}`) ? from : home, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <h1 className="text-2xl font-medium text-slate-900">Log in to your account</h1>
        <p className="mt-1 text-sm text-slate-500">Patients, doctors and administrators sign in here.</p>
      </div>
      {location.state?.message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{location.state.message}</div>
      )}
      <ErrorMessage message={serverError} />
      <Input label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set} error={errors.email} required />
      <Input label="Password" name="password" type="password" autoComplete="current-password" value={values.password} onChange={set} error={errors.password} required />
      <div className="text-right text-sm"><Link to="/forgot-password" className="text-brand-600 hover:underline">Forgot password?</Link></div>
      <Button type="submit" loading={loading} icon={LogIn} className="w-full">Log in</Button>
      <p className="text-center text-sm text-slate-500">
        New here? <Link to="/register" className="font-medium text-brand-600 hover:underline">Create an account</Link>
      </p>
    </form>
  );
}
