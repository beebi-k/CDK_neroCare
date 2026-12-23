import { Navigate, Route, Routes } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import PublicLayout from "../layouts/PublicLayout";
import PatientLayout from "../layouts/PatientLayout";
import DoctorLayout from "../layouts/DoctorLayout";
import AdminLayout from "../layouts/AdminLayout";
import ProtectedRoute from "./ProtectedRoute";
import RoleBasedRoute from "./RoleBasedRoute";

import Home from "../pages/public/Home";
import About from "../pages/public/About";
import Services from "../pages/public/Services";
import Contact from "../pages/public/Contact";
import NotFound from "../pages/public/NotFound";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import ForgotPassword from "../pages/auth/ForgotPassword";
import ResetPassword from "../pages/auth/ResetPassword";
import VerifyEmail from "../pages/auth/VerifyEmail";

import PatientDashboard from "../pages/patient/PatientDashboard";
import MyProfile from "../pages/patient/MyProfile";
import CKDPrediction from "../pages/patient/CKDPrediction";
import HealthRecords from "../pages/patient/HealthRecords";
import AddHealthRecord from "../pages/patient/AddHealthRecord";
import Reports from "../pages/patient/Reports";
import Emergency from "../pages/patient/Emergency";
import FindHospitals from "../pages/patient/FindHospitals";
import FindDoctors from "../pages/patient/FindDoctors";
import Appointments from "../pages/patient/Appointments";
import AIHealthAssistant from "../pages/patient/AIHealthAssistant";

import DoctorDashboard from "../pages/doctor/DoctorDashboard";
import DoctorProfile from "../pages/doctor/DoctorProfile";
import PatientList from "../pages/doctor/PatientList";
import PatientDetails from "../pages/doctor/PatientDetails";
import AppointmentManagement from "../pages/doctor/AppointmentManagement";
import Consultation from "../pages/doctor/Consultation";

import AdminDashboard from "../pages/admin/AdminDashboard";
import UserManagement from "../pages/admin/UserManagement";
import DoctorVerification from "../pages/admin/DoctorVerification";
import HospitalManagement from "../pages/admin/HospitalManagement";
import SystemActivity from "../pages/admin/SystemActivity";

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/services" element={<Services />} />
        <Route path="/contact" element={<Contact />} />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleBasedRoute roles={["patient"]} />}>
          <Route path="/patient" element={<PatientLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<PatientDashboard />} />
            <Route path="profile" element={<MyProfile />} />
            <Route path="ckd-prediction" element={<CKDPrediction />} />
            <Route path="health-records" element={<HealthRecords />} />
            <Route path="health-records/new" element={<AddHealthRecord />} />
            <Route path="health-records/:id/edit" element={<AddHealthRecord />} />
            <Route path="reports" element={<Reports />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="find-hospitals" element={<FindHospitals />} />
            <Route path="find-doctors" element={<FindDoctors />} />
            <Route path="appointments" element={<Appointments />} />
            <Route path="ai-assistant" element={<AIHealthAssistant />} />
          </Route>
        </Route>

        <Route element={<RoleBasedRoute roles={["doctor"]} />}>
          <Route path="/doctor" element={<DoctorLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DoctorDashboard />} />
            <Route path="profile" element={<DoctorProfile />} />
            <Route path="patients" element={<PatientList />} />
            <Route path="patients/:patientId" element={<PatientDetails />} />
            <Route path="appointments" element={<AppointmentManagement />} />
            <Route path="consultation/:appointmentId" element={<Consultation />} />
          </Route>
        </Route>

        <Route element={<RoleBasedRoute roles={["admin"]} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="doctors" element={<DoctorVerification />} />
            <Route path="hospitals" element={<HospitalManagement />} />
            <Route path="activity" element={<SystemActivity />} />
          </Route>
        </Route>
      </Route>

      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
