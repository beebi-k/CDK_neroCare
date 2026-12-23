import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import BloodPressureChart from "../../components/charts/BloodPressureChart";
import CreatinineChart from "../../components/charts/CreatinineChart";
import EGFRChart from "../../components/charts/EGFRChart";
import HealthTrendsChart from "../../components/charts/HealthTrendsChart";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import HealthRecordTable from "../../components/health/HealthRecordTable";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as healthService from "../../services/healthService";
import { formatDateTime } from "../../utils/formatters";

export default function HealthRecords() {
  const navigate = useNavigate();
  const { success, error } = useNotifications();
  const { data, loading, error: loadError, execute } = useApi(healthService.listRecords, { params: [{ limit: 500 }] });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await healthService.deleteRecord(toDelete.id);
      success("Record deleted");
      setToDelete(null);
      execute({ limit: 500 });
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const records = data || [];
  return (
    <>
      <PageHeader title="Health records" subtitle="Your saved measurements and trends."
        actions={<Link to="/patient/health-records/new"><Button icon={Plus}>Add record</Button></Link>} />
      {loading ? <LoadingSpinner /> : loadError ? <ErrorMessage message={loadError} onRetry={() => execute({ limit: 500 })} /> : (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Serum creatinine" subtitle="mg/dL · green band marks the typical range"><CreatinineChart records={records} /></Card>
            <Card title="eGFR" subtitle="Dashed lines mark 60, 30 and 15"><EGFRChart records={records} /></Card>
            <Card title="Blood pressure"><BloodPressureChart records={records} /></Card>
            <Card title="Other measurements"><HealthTrendsChart records={records} /></Card>
          </div>
          <Card title="All measurements" padded={false} className="overflow-hidden">
            <div className="p-4"><HealthRecordTable records={records} onEdit={(r) => navigate(`/patient/health-records/${r.id}/edit`)} onDelete={setToDelete} /></div>
          </Card>
        </div>
      )}
      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete this record?" size="sm"
        footer={<><Button variant="secondary" onClick={() => setToDelete(null)}>Keep it</Button><Button variant="danger" loading={deleting} onClick={confirmDelete}>Delete</Button></>}>
        <p className="text-sm text-slate-600">The measurements recorded on <strong>{toDelete && formatDateTime(toDelete.measured_at)}</strong> will be permanently deleted.</p>
      </Modal>
    </>
  );
}
