import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../../components/common/ErrorMessage";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import PageHeader from "../../components/common/PageHeader";
import HealthRecordForm from "../../components/health/HealthRecordForm";
import Card from "../../components/ui/Card";
import useApi from "../../hooks/useApi";
import useNotifications from "../../hooks/useNotifications";
import { getErrorMessage } from "../../services/api";
import * as healthService from "../../services/healthService";

/** Used for both /health-records/new and /health-records/:id/edit */
export default function AddHealthRecord() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error } = useNotifications();
  const [saving, setSaving] = useState(false);
  const existing = useApi(healthService.getRecord, { immediate: !!id, params: [id] });

  const submit = async (payload) => {
    setSaving(true);
    try {
      if (id) await healthService.updateRecord(id, payload);
      else await healthService.createRecord(payload);
      success(id ? "Record updated" : "Record saved");
      navigate("/patient/health-records");
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title={id ? "Edit health record" : "Add health record"} subtitle="Enter any measurements you have. At least one value is required." />
      <Card>
        {id && existing.loading ? <LoadingSpinner /> : id && existing.error ? <ErrorMessage message={existing.error} /> : (
          <HealthRecordForm initial={id ? existing.data : null} onSubmit={submit} submitting={saving} submitLabel={id ? "Update record" : "Save record"} />
        )}
      </Card>
    </>
  );
}
