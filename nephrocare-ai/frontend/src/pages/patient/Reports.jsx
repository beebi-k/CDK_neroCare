import { useRef, useState } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Input from "../../components/ui/Input";
import Modal from "../../components/ui/Modal";
import Table from "../../components/ui/Table";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as healthService from "../../services/healthService";
import { todayInput } from "../../utils/dateUtils";
import { downloadBlob, formatBytes, formatDate } from "../../utils/formatters";

const MAX_MB = 10;
const ALLOWED = ["application/pdf", "image/png", "image/jpeg"];

export default function Reports() {
  const { success, error } = useNotifications();
  const { data, loading, error: loadError, execute } = useApi(healthService.listReports);
  const fileRef = useRef(null);
  const [form, setForm] = useState({ title: "", report_date: "", notes: "", file: null });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.title.trim().length < 2) errs.title = "Enter a title";
    if (!form.file) errs.file = "Choose a file";
    else if (!ALLOWED.includes(form.file.type)) errs.file = "Only PDF, PNG or JPEG files are allowed";
    else if (form.file.size > MAX_MB * 1024 * 1024) errs.file = `File must be smaller than ${MAX_MB} MB`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setUploading(true);
    try {
      await healthService.uploadReport({ file: form.file, title: form.title.trim(), report_date: form.report_date, notes: form.notes.trim() });
      success("Report uploaded");
      setForm({ title: "", report_date: "", notes: "", file: null });
      if (fileRef.current) fileRef.current.value = "";
      execute();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const download = async (r) => {
    setBusyId(r.id);
    try {
      downloadBlob(await healthService.downloadReport(r.id), r.original_filename);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    setBusyId(toDelete.id);
    try {
      await healthService.deleteReport(toDelete.id);
      success("Report deleted");
      setToDelete(null);
      execute();
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    { key: "title", header: "Title", render: (r) => <span className="flex items-center gap-2 font-medium"><FileText size={16} className="text-slate-400" aria-hidden />{r.title}</span> },
    { key: "report_date", header: "Report date", render: (r) => formatDate(r.report_date) },
    { key: "original_filename", header: "File" },
    { key: "size_bytes", header: "Size", render: (r) => formatBytes(r.size_bytes) },
    { key: "created_at", header: "Uploaded", render: (r) => formatDate(r.created_at) },
    { key: "actions", header: "", render: (r) => (
      <div className="flex gap-1">
        <Button size="sm" variant="secondary" icon={Download} loading={busyId === r.id} onClick={() => download(r)}>Download</Button>
        <Button size="sm" variant="ghost" aria-label="Delete report" className="text-red-600" onClick={() => setToDelete(r)}><Trash2 size={15} /></Button>
      </div>
    ) },
  ];

  return (
    <>
      <PageHeader title="Medical reports" subtitle="Upload lab reports and scans (PDF, PNG or JPEG, up to 10 MB). Only you can see them." />
      <div className="space-y-6">
        <Card title="Upload a report">
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
            <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} placeholder="e.g. Kidney function test – March" required />
            <Input label="Report date" type="date" max={todayInput()} value={form.report_date} onChange={(e) => setForm({ ...form, report_date: e.target.value })} />
            <Input label="File" type="file" ref={fileRef} accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} error={errors.file} required />
            <Input label="Notes (optional)" value={form.notes} maxLength={1000} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <div className="sm:col-span-2"><Button type="submit" icon={Upload} loading={uploading}>Upload report</Button></div>
          </form>
        </Card>
        <Card title="Your reports" padded={false}>
          <div className="p-4">
            {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute()} /> : (
              <Table columns={columns} rows={data || []} empty="No reports uploaded yet" />
            )}
          </div>
        </Card>
      </div>
      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete this report?" size="sm"
        footer={<><Button variant="secondary" onClick={() => setToDelete(null)}>Keep it</Button><Button variant="danger" loading={!!busyId} onClick={remove}>Delete</Button></>}>
        <p className="text-sm text-slate-600">“{toDelete?.title}” and its file will be permanently deleted.</p>
      </Modal>
    </>
  );
}
