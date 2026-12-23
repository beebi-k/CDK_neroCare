import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { KeyRound } from "lucide-react";
import * as authService from "../../services/authService";
import { getErrorMessage } from "../../services/api";
import { passwordError } from "../../utils/validators";
import Button from "../ui/Button";
import Input from "../ui/Input";
import ErrorMessage from "../common/ErrorMessage";

export default function ResetPasswordForm() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const [values, setValues] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const errs = {};
    const pe = passwordError(values.password);
    if (pe) errs.password = pe;
    if (values.confirm !== values.password) errs.confirm = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    try {
      const res = await authService.resetPassword(token, values.password);
      navigate("/login", { replace: true, state: { message: res.message } });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <h1 className="text-2xl font-medium text-slate-900">Invalid reset link</h1>
        <p className="text-sm text-slate-600">This link is missing its token. Please request a new one.</p>
        <Link to="/forgot-password"><Button>Request new link</Button></Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <h1 className="text-2xl font-medium text-slate-900">Set a new password</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a strong password you don't use elsewhere.</p>
      </div>
      <ErrorMessage message={error} />
      <Input label="New password" type="password" autoComplete="new-password" value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} error={errors.password} required />
      <Input label="Confirm password" type="password" autoComplete="new-password" value={values.confirm} onChange={(e) => setValues({ ...values, confirm: e.target.value })} error={errors.confirm} required />
      <Button type="submit" loading={loading} icon={KeyRound} className="w-full">Update password</Button>
    </form>
  );
}
