import { localizedMetadata } from "@/lib/localized-metadata";
import AppointmentStatus from "./status-form";

export async function generateMetadata() {
  return localizedMetadata({ title: "Appointment Status | ARSH Hospital", description: "Check your past and upcoming ARSH appointments using your mobile number.", robots: { index: false, follow: false } });
}

export default function AppointmentStatusPage() { return <AppointmentStatus />; }
