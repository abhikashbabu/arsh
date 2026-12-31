/** The API field is a visibility flag, not a surgery count. */
export function hasSurgeriesPerformed(doctor) {
  return [true, 1, '1', 'true'].includes(doctor?.surgeries_performed);
}

export function doctorSurgeriesBadge(doctor) {
  return hasSurgeriesPerformed(doctor) ? '<span class="doctor-surgeries"><i class="bi bi-check2-circle" aria-hidden="true"></i><span>Surgeries performed</span></span>' : '';
}

export const doctorSurgeriesCss = `
body .doctor-surgeries{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;max-width:100%;margin:12px 0 14px;padding:5px 9px;border:1px solid #cbdcf0;border-radius:8px;background:#edf4fc;color:#073d78;font-size:12px;font-weight:600;line-height:1.5;white-space:normal;overflow-wrap:anywhere}
body .doctor-surgeries>i{flex:none;color:#d7192e;font-size:14px}
body .doctor-surgeries>span{min-width:0}
`;
