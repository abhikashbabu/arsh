# Appointment status by mobile number — no OTP

The frontend route `/appointment-status` and shared footer link are ready.
Implement/deploy this proposed CI4 endpoint to enable the lookup. The frontend
has no OTP, challenge or verification-session flow.

## POST /api/v1/appointments/status/history

JSON request:
```json
{"phone":"9000000000","page":1,"per_page":10}
```

JSON response:
```json
{"ok":true,"data":[{"id":123,"token_number":"ARSH-0123","status":"pending","date":"2027-01-03","start":null}],"meta":{"page":1,"per_page":10,"total":1,"last_page":1}}
```

Normalize the supplied phone consistently with stored booking phone numbers.
Return all matching past/upcoming appointments, newest first, with pagination.
Use status values `pending`, `confirmed`, `completed`, `cancelled`.
An empty result is `ok:true`, `data:[]`, `meta.last_page:1`.
Use 422 for invalid phone numbers and 429 for rate limits.

This phone-only endpoint returns only basic token/date/time/status information.
Do not return patient names, gender, age, email, diagnoses, department, clinical
notes or medical reports through this unauthenticated endpoint. Enforce a strict
response-field allowlist on the backend as well as phone/IP rate limits and
pagination bounds. Mobile numbers belong in POST bodies, not URLs or logs.

Set `Cache-Control: private, no-store`. Do not use public CMS caches/snapshots.
The frontend keeps lookup results in component memory only and clears them when
changing the mobile number, closing the results, or leaving the page.
No real phone lookup, SMS or appointment creation was performed during tests.

## POST /api/v1/appointments/status/details

The history cards now include a View appointment details action. Implement this
additional endpoint to return the full booking receipt, without expanding the
history listing to include patient details.

Request: `{"phone":"9000000000","appointment_id":123,"token_number":"ARSH-0123"}`

Response:
```json
{"ok":true,"data":{"id":123,"token_number":"ARSH-0123","status":"pending","name":"Patient name","phone":"9000000000","gender":null,"age":26,"doctor_id":null,"doctor_name":null,"speciality_name":"Orthopaedics","date":"2027-01-03","start":null,"type":"Normal","consultation_fee":null}}
```

Filter by both the appointment ID and normalized phone. If a token is sent, check
it matches as well. Return a generic 404 for mismatched combinations. Never look
up by appointment ID alone. Return only booking receipt fields; no diagnoses,
clinical notes or medical reports. Apply the same no-store headers and rate
limits as history. No OTP is added by the frontend.

Until this endpoint is deployed, the detail view shows the already returned basic
history fields with an unavailable message and retry button. It does not invent
missing patient details, assignment, fees or a confirmed booking.
