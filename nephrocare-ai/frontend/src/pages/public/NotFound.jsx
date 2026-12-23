import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";

export default function NotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center px-4 text-center">
      <div>
        <p className="text-6xl font-medium text-brand-600">404</p>
        <h1 className="mt-2 text-2xl font-medium text-slate-900">Page not found</h1>
        <p className="mt-1 text-slate-500">The page you are looking for doesn't exist or has moved.</p>
        <Link to="/" className="mt-6 inline-block"><Button>Back to home</Button></Link>
      </div>
    </div>
  );
}
