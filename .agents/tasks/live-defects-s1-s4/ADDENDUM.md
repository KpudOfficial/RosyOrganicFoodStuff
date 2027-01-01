# ADDENDUM — user clarification received mid-run (binding; read before finalizing the plan)

Symptom S1 root cause is CONFIRMED BY THE USER as a MISSING FEATURE, not a broken request path: "I can't edit videos because the button is not there yet." VideosPage currently has Add Video, publish toggle, and delete — there is NO edit control on video cards.

Required implementation (treat as part of the fix scope):
1. frontend/src/pages/dashboard/VideosPage.jsx — add an Edit (pencil) button on each video card alongside delete. Clicking it opens the SAME add/edit modal pattern used by ProductsPage, prefilled from the row: title, description, published checkbox, thumbnail preview when thumbnail_url resolves; source mode selector initialized from the row's type (embed rows show the embed URL field; uploaded-file rows show the file input labeled 'Replace video file' — leaving it empty keeps the existing file), and description of the other source disabled/hidden per the backend XOR rule.
2. Save must PATCH via the existing dashboard video update API with the FormData/multipart shape the backend probe already covers (title/description/published, optional new file or embed_url, optional thumbnail), honoring the serializer's file/embed XOR — editing a file-row's text fields WITHOUT touching the file must succeed, and switching source types must be done by clearing one and setting the other only when the backend accepts it; where the backend forbids a switch, show the backend's message rather than failing silently.
3. Keep Add Video, publish toggle, and delete behaviors unchanged; modal cancel resets state.
4. Include VideosPage edit flow assertions in the verification evidence (component diff review acceptable — no browser runtime available), and keep the planned backend multipart empty-string hardening since it directly protects this new edit flow.

All other symptoms (S2 white-screen refresh, S3 Django Admin link, S4 logout) remain as originally scoped, with their probe-matrix extensions and logout hardening unchanged.
