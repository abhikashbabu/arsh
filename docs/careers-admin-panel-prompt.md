# ARSH Careers admin panel — implementation prompt

Existing ARSH CodeIgniter backend mein Careers module upgrade karo. Next.js frontend ka naya Doctor Careers page ready hai. Existing APIs aur old applications ko compatible rakho; hospital ke current admin UI aur permissions follow karo.

## 1. Job openings management

Admin se job add, edit, publish/unpublish, close aur display order manage ho. Fields:

- `id`: database ID
- `position`: short position name; dropdown aur application mein yahi value jayegi
- `title`: qualification ke saath card heading
- `experience`: display text, e.g. "3 years or more"
- `salary`: display text, e.g. "As per industry standards"; frontend ₹ prefix lagata hai
- `location`: e.g. "Gaya, Bihar"
- `description`: plain text; line breaks supported
- `is_active`: boolean
- `sort_order`: integer

Supplied HTML ki five initial openings seed karo: Consultant Physician, General Surgeon, Pediatrician, Emergency Medical Officer, Resident Medical Officer. Inki qualification, experience aur description supplied template se lo. Existing jobs hon to duplicate mat banao. Closed job ki purani applications preserve karo.

## 2. Applications inbox

Table mein applicant name, mobile, email, position, qualification, registration number, experience, applied date aur status dikhao. Detail screen mein message, complete application aur CV view/download ho. Filters: position, status, date range; name/mobile/email search; pagination; filtered CSV export. CV download sirf authorized HR/admin ko mile.

Statuses: New, Reviewing, Shortlisted, Interview Scheduled, Selected, Rejected. Internal notes, interview date/time aur status change history save karo. Dashboard counts aur unread/New badge dikhao. Frontend success tabhi return ho jab application aur CV successfully save ho chuke hon.

## 3. Public configuration API

`GET https://arsh.appsredx.com/api/v1/careers`

Existing `data.title`, `submit_url`, `method`, `content_type`, `fields` aur `resume` retain karo. `data.openings` array add karo, active jobs ko `sort_order` ke order mein return karo. Har item mein upar listed public job fields hon. No jobs ke liye `openings: []` explicitly return karo; key absent hone par frontend supplied HTML ki five openings fallback dikhata hai. Public API mein applicant data, CV URLs, internal notes ya admin-only information mat bhejo.

`fields` mein ye exact names use karo:

```text
name, email, mobile, position, qualification, registration_no,
experience, resume, message
```

Har field ka `label`, `required`, `type` aur text fields ka `max_length` configuration return karo. Message optional hai, baaki required. Resume config: `extensions: ["pdf", "doc", "docx"]`, `max_bytes: 2097152`, `max_mb: 2`. Frontend maximum 2 MB enforce karta hai.

## 4. Submit API

`POST https://arsh.appsredx.com/api/v1/careers/apply`

`multipart/form-data` accept karo. Saare nine fields save karo. Mobile ka API field `mobile` hai, HTML template wala `phone` nahi. API opening ID available hone par frontend optional `job_id` bhi bhejta hai; ise selected active job se verify karo aur application ke saath position snapshot preserve karo. Seeded fallback form mein job_id absent ho sakta hai, isliye position se resolve karo. No openings par "General application" position accept karo.

Validation: name 120 characters; email 254 and valid email; mobile 10–15 digits after formatting normalization; position 160; qualification 254; registration_no 100; experience numeric 0–50, decimals allowed; message max 5000; CV nonempty PDF/DOC/DOCX up to 2 MB. Server par file type/content aur size validate karo; generated filenames aur protected storage use karo. Existing admin upload/storage conventions follow karo.

Success: HTTP 201 (ya compatible 200), `{"ok":true,"message":"Your application has been submitted."}`. Validation failure: HTTP 422, `{"ok":false,"message":"Please check your details.","errors":{"qualification":"Qualification is required."}}`. Error keys exact form field names se match karein. Failed save/upload par success mat return karo. Current production frontend origin ka existing CORS support retain karo.

## 5. Verify

Job publish/close/reorder, all nine saved fields, selected job mapping, zero years experience, file limits, required-field errors, HR statuses/notes/history, filtering/export aur authorized CV access verify karo. Real applicant data ya email notifications use kiye bina test fixtures use karo. API response contract aur database migration details document karo.
