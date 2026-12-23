import { useNavigate } from "react-router-dom";
import { Eye } from "lucide-react";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Table from "../../components/ui/Table";
import useApi from "../../hooks/useApi";
import * as doctorService from "../../services/doctorService";
import { ageFromDob } from "../../utils/dateUtils";
import { capitalize, formatDate } from "../../utils/formatters";

export default function PatientList() {
  const navigate = useNavigate();
  const { data, loading, error, execute } = useApi(doctorService.getMyPatients);
  const columns = [
    { key: "full_name", header: "Patient", render: (p) => <span className="font-medium">{p.full_name}</span> },
    { key: "age", header: "Age", render: (p) => ageFromDob(p.date_of_birth) ?? "—" },
    { key: "gender", header: "Gender", render: (p) => capitalize(p.gender) || "—" },
    { key: "blood_group", header: "Blood group" },
    { key: "last", header: "Last appointment", render: (p) => formatDate(p.last_appointment_at) },
    { key: "view", header: "", render: (p) => <Button size="sm" variant="secondary" icon={Eye} onClick={() => navigate(`/doctor/patients/${p.id}`)}>View records</Button> },
  ];
  return (
    <>
      <PageHeader title="My patients" subtitle="Only patients who accepted an appointment with you and chose to share their records appear here." />
      <Card padded={false}>
        <div className="p-4">
          {loading ? <LoadingSpinner /> : error ? <ErrorMessage message={error} onRetry={() => execute()} /> : (
            <Table columns={columns} rows={data || []} empty="No patients have shared their records with you yet" />
          )}
        </div>
      </Card>
    </>
  );
}
