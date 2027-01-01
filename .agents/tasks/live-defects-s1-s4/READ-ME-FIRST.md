# READ ME FIRST — mid-run user clarification (binding for this run)

Symptom S1 ("can't edit videos") is reclassified: the user confirms the edit button does not exist yet on dashboard video cards. It is a missing-feature gap, not a failing request path.

Before writing or executing the plan:
1. Read `ADDENDUM.md` in this directory — it specifies the required VideosPage edit control and prefilled modal (ProductsPage modal pattern; source-mode initialized from the row type; replace-file input that keeps the existing file when left empty; backend file/embed XOR respected with its error surfaced), and requires the flow to be covered in verification evidence.
2. Keep the remaining scope unchanged: S2 dashboard-subroute refresh probe matrix and any catch-all fixes, S3 Django Admin same-origin link investigation, S4 logout cleanup/navigation hardening, multipart empty-string serializer hardening, single gated push to origin master, and the Cloudflare purge user-action in the final report.
