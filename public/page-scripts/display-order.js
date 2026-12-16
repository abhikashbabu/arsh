// Preserve API order after the departments and doctor featured by the hospital.
const departmentPriority = ['3', '1', '4', '15'];

/** @template {{ id: string | number }} T @param {T[]} items @returns {T[]} */
export function orderSpecialities(items) {
  const rank = item => {
    const index = departmentPriority.indexOf(String(item.id));
    return index < 0 ? departmentPriority.length : index;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** @template {{ id: string | number, name?: string, slug?: string }} T @param {T[]} items @returns {T[]} */
export function orderDoctors(items) {
  const featured = doctor => String(doctor.id) === '1' || /navneet.*ni[sc]+h?al/i.test(`${doctor.name || ''} ${doctor.slug || ''}`);
  return [...items].sort((a, b) => Number(featured(b)) - Number(featured(a)));
}
