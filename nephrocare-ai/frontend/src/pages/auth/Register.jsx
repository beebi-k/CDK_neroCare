import { Navigate } from "react-router-dom";
import RegisterForm from "../../components/auth/RegisterForm";
import useAuth from "../../hooks/useAuth";
import { ROLE_HOME } from "../../utils/constants";

export default function Register() {
  const { user } = useAuth();
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <RegisterForm />;
}
