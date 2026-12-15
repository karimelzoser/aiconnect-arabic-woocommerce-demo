# Judging loop (15 Dec 2026)
Round 1 scores: UX 7, Arabic RTL 8, visual 6 (tofu header, wide empty bubbles, clipped history),
tool correctness 9, model answers 0 (deterministic only), video pacing 3 (60s, dead opening),
README 7, reply 7. Fixes: real model via n8n-held OpenAI credential (Responses API, agent +
4 store tools), 26.5s video action from frame 1 word-by-word, dynamic bubbles, header/footer
tofu removed, markdown stripped from answers, honest README/reply.
Round 2: UX 8, Arabic RTL 9, visual 8, tools 9 (prices verified vs catalogue: 349/60/628/399
out-of-stock), model 9 (Egyptian Arabic, tool-grounded, 5/5 questions), video 8 (no dead
seconds, progress bar, step counter), README 9, reply 8.
Remaining weak parts / blockers: AI Wallet chat unverified (extension unavailable);
recording is labelled rendered frames, not browser capture (no usable Chromium);
GitHub repo creation blocked for integration (403) and binary push unsupported by connector —
needs Karim to create empty public repo + select it for the Muse GitHub App, then text files
push; recording/screenshots binary still cannot go through connector snapshot.
