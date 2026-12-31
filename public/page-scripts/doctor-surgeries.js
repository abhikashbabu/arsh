/** Preserve the API's positive integer count; old boolean flags are not counts. */
export function doctorSurgeryCount(doctor) {
  const value = doctor?.surgeries_performed;
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value.trim()))) return 0;
  const count = Number(value);
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

export function hasSurgeriesPerformed(doctor) {
  return doctorSurgeryCount(doctor) > 0;
}

export function doctorSurgeriesBadge(doctor) {
  const count = doctorSurgeryCount(doctor);
  return count ? `<span class="doctor-surgeries"><i class="bi bi-check2-circle" aria-hidden="true"></i><span>${count} <span>Surgeries performed</span></span></span>` : '';
}

export const doctorSurgeriesCss = `
body .doctor-surgeries{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;max-width:100%;margin:4px 0 6px;padding:5px 9px;border:1px solid #cbdcf0;border-radius:8px;background:#edf4fc;color:#073d78;font-size:12px;font-weight:600;line-height:1.5;white-space:normal;overflow-wrap:anywhere}
body .doctor-surgeries>i{flex:none;color:#d7192e;font-size:14px}
body .doctor-surgeries>span{min-width:0}
`;
