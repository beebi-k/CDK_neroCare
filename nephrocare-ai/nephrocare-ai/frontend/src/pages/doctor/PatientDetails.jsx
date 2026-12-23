import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BloodPressureChart from "../../components/charts/BloodPressureChart";
import CreatinineChart from "../../components/charts/CreatinineChart";
import EGFRChart from "../../components/charts/EGFRChart";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import HealthRecordTable from "../../components/health/HealthRecordTable";
import PredictionHistory from "../../components/prediction/PredictionHistory";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import useApi from "../../hooks/useApi";
import * as doctorService from "../../services/doctorService";
import { ageFromDob } from "../../utils/dateUtils";
import { capitalize } from "../../utils/formatters";

export default function PatientDetails() {
  const { patientId } = useParams();
  const { data, loading, error, execute } = useApi(doctorService.getPatientDetails, { params: [patientId] });
  const back = <Link to="/doctor/patients"><Button variant="secondary" icon={ArrowLeft}>All patients</Button></Link>;

  if (loading) return <LoadingSpinner />;
  if (error) return (<><PageHeader title="Patient records" actions={back} /><ErrorMessage message={error} onRetry={() => execute(patientId)} /></>);
  const { patient: p, health_records: records, predictions } = data;
  return (
    <>
      <PageHeader title={p.full_name} subtitle="Shared by the patient for your appointment. Access ends if they stop sharing." actions={back} />
      <div className="space-y-6">
        <Card title="Patient information">
          <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div><dt className="text-slate-500">Age</dt><dd className="font-medium">{ageFromDob(p.date_of_birth) ?? "—"}</dd></div>
            <div><dt className="text-slate-500">Gender</dt><dd className="font-medium">{capitalize(p.gender) || "—"}</dd></div>
            <div><dt className="text-slate-500">Blood group</dt><dd className="font-medium">{p.blood_group || "—"}</dd></div>
            <div><dt className="text-slate-500">Phone</dt><dd className="font-medium">{p.phone || "—"}</dd></div>
            <div className="sm:col-span-2 lg:col-span-4"><dt className="text-slate-500">Medical history</dt><dd className="whitespace-pre-wrap">{p.medical_history || "Not provided"}</dd></div>
            {p.emergency_contact_name && <div className="sm:col-span-2"><dt className="text-slate-500">Emergency contact</dt><dd className="font-medium">{p.emergency_contact_name} {p.emergency_contact_phone && `· ${p.emergency_contact_phone}`}</dd></div>}
          </dl>
        </Card>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Creatinine"><CreatinineChart records={records} height={220} /></Card>
          <Card title="eGFR"><EGFRChart records={records} height={220} /></Card>
          <Card title="Blood pressure"><BloodPressureChart records={records} height={220} /></Card>
        </div>
        <Card title="Measurements" padded={false}><div className="p-4"><HealthRecordTable records={records} readOnly /></div></Card>
        <Card title="CKD screening history" subtitle="ML screening estimates are decision-support only" actions={<Badge>{predictions.length}</Badge>} padded={false}>
          <div className="p-4"><PredictionHistory items={predictions} /></div>
        </Card>
      </div>
    </>
  );
}
