/** @param {{ speciality?: string | null, designation?: string | null }} doctor */
export function doctorLabel(doctor) {
  const department = typeof doctor?.speciality === 'string' ? doctor.speciality.trim() : '';
  const designation = typeof doctor?.designation === 'string' ? doctor.designation.trim() : '';
  return designation || department;
}
