import { useState } from "react";
import { Search } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import Select from "../../components/ui/Select";
import Table from "../../components/ui/Table";
import useApi from "../../hooks/useApi";
import useAuth from "../../hooks/useAuth";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as userService from "../../services/userService";
import { capitalize, formatDate } from "../../utils/formatters";

const PAGE = 25;

export default function UserManagement() {
  const { user: me } = useAuth();
  const { success, error } = useNotifications();
  const [filters, setFilters] = useState({ q: "", role: "" });
  const [applied, setApplied] = useState({ skip: 0, limit: PAGE });
  const { data, loading, error: loadError, execute } = useApi(userService.listUsers, { params: [applied] });
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const search = (e) => {
    e?.preventDefault();
    const p = { skip: 0, limit: PAGE, ...(filters.q.trim() && { q: filters.q.trim() }), ...(filters.role && { role: filters.role }) };
    setApplied(p);
    execute(p);
  };
  const page = (skip) => { const p = { ...applied, skip }; setApplied(p); execute(p); };

  const toggle = async () => {
    setBusy(true);
    try {
      await userService.setUserActive(target.id, !target.is_active);
      success(`Account ${target.is_active ? "deactivated" : "activated"}`);
      setTarget(null);
      execute(applied);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: "full_name", header: "Name", render: (u) => <span className="font-medium">{u.full_name}</span> },
    { key: "email", header: "Email" },
    { key: "role", header: "Role", render: (u) => <Badge color={u.role === "admin" ? "brand" : u.role === "doctor" ? "blue" : "slate"}>{capitalize(u.role)}</Badge> },
    { key: "is_active", header: "Status", render: (u) => <Badge color={u.is_active ? "green" : "red"}>{u.is_active ? "Active" : "Deactivated"}</Badge> },
    { key: "email_verified", header: "Email", render: (u) => (u.email_verified ? "Verified" : "Unverified") },
    { key: "created_at", header: "Joined", render: (u) => formatDate(u.created_at) },
    { key: "actions", header: "", render: (u) => (
      <Button size="sm" variant={u.is_active ? "secondary" : "success"} disabled={u.id === me.id} onClick={() => setTarget(u)}>{u.is_active ? "Deactivate" : "Activate"}</Button>
    ) },
  ];

  const total = data?.total || 0;
  return (
    <>
      <PageHeader title="User management" subtitle="Search users and activate or deactivate accounts." />
      <form onSubmit={search} className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-surface p-4 shadow-sm">
        <Input className="min-w-[14rem] flex-1" label="Name or email" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
        <Select className="w-44" label="Role" value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })} placeholder="All roles" options={["patient", "doctor", "admin"].map((r) => ({ value: r, label: capitalize(r) }))} />
        <Button type="submit" icon={Search}>Search</Button>
      </form>
      <Card padded={false}>
        <div className="p-4">
          {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute(applied)} /> : (
            <>
              <Table columns={columns} rows={data.items} empty="No users match your search" />
              <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                <span>{total === 0 ? "0" : `${applied.skip + 1}–${Math.min(applied.skip + PAGE, total)}`} of {total}</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" disabled={applied.skip === 0} onClick={() => page(Math.max(0, applied.skip - PAGE))}>Previous</Button>
                  <Button size="sm" variant="secondary" disabled={applied.skip + PAGE >= total} onClick={() => page(applied.skip + PAGE)}>Next</Button>
                </div>
              </div>
            </>
          )}
        </div>
      </Card>
      <Modal open={!!target} onClose={() => setTarget(null)} title={target?.is_active ? "Deactivate account?" : "Activate account?"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button><Button variant={target?.is_active ? "danger" : "success"} loading={busy} onClick={toggle}>Confirm</Button></>}>
        <p className="text-sm text-slate-600">{target?.is_active
          ? `${target?.full_name} will be signed out and will not be able to log in until reactivated.`
          : `${target?.full_name} will be able to log in again.`}</p>
      </Modal>
    </>
  );
}
