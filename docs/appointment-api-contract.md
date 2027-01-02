# Booking API change needed

The Next.js frontend now allows a speciality, a doctor, or both, and allows the
time slot and gender to remain unselected. The date and consent remain required.
Patient name, phone and age remain required; email remains optional.

The live `POST /api/v1/appointments` validation currently requires `doctor_id`,
`start` and `gender`. This was verified using an empty validation request only;
no real appointment was created. Consequently the relaxed frontend submissions
will not save until the backend supports the contract below.

- Require at least one valid existing `speciality_id` or `doctor_id`.
- Allow either ID to be absent. When both are supplied, validate their relationship.
- Allow `start` and `gender` to be absent; do not substitute a fake time or gender.
- Validate availability only when a doctor and slot have been supplied.
- Store requests without an assigned doctor or slot for staff confirmation.
- Return `status: "pending"` for such saved requests. Return `status: "confirmed"`
  only after a doctor and a real slot are assigned and confirmed, with `doctor_id`
  and `start` in the response. The frontend defaults to pending when confirmation
  is absent; it hides the token and confirmed-visit instructions for pending requests.
- Compute fees and booking status on the server, including the speciality-only case.
- Update persistence requirements as well as request validation if existing database
  columns require a doctor, gender or slot.

The frontend continues using the same appointments endpoint and canonical IDs,
gender values, consultation type and consent codes. It does not create an enquiry
instead of an appointment, or invent a doctor/slot to bypass validation.
