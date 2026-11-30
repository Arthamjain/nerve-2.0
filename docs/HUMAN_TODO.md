# For the owner

Things only you can do. Nothing here blocks the build. Each line says what is missing, what the app does meanwhile, and what to do.

| ID | Missing | Meanwhile | What to do |
| --- | --- | --- | --- |
| HUMAN-01 | Google Cloud OAuth client for the Google Health API | Health Connect is the source | Only needed if you want the cloud route; Health Connect already carries the Air's data |
| HUMAN-02 | A week of real Air data compared with Google Health | Scores are checked against the spec's vectors and the demo | Wear the Air, open Nerve 2.0 and Google Health side by side for a week |
| HUMAN-05 | Review of the Hindi strings | They ship as written | Switch the phone to Hindi and read through |
| HUMAN-09 | Back up `.secrets/` (the APK signing key) | It lives only on this Mac and in the repo's encrypted secrets | Copy the folder to a USB drive or password manager. Losing it means the next APK cannot install over the old one |
