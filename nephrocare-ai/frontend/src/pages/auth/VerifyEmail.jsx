import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as authService from "../../services/authService";
import { getErrorMessage } from "../../services/api";
import Button from "../../components/ui/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState({ loading: !!token, message: token ? "" : "This verification link is missing its token.", ok: false });

  useEffect(() => {
    if (!token) return;
    let active = true;
    authService.verifyEmail(token)
      .then((r) => active && setState({ loading: false, ok: true, message: r.message }))
      .catch((e) => active && setState({ loading: false, ok: false, message: getErrorMessage(e) }));
    return () => { active = false; };
  }, [token]);

  if (state.loading) return <LoadingSpinner label="Verifying your email…" />;
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-2xl font-medium text-slate-900">{state.ok ? "Email verified" : "Verification failed"}</h1>
      <p className="text-sm text-slate-600">{state.message}</p>
      <Link to="/login"><Button>Go to login</Button></Link>
    </div>
  );
}
