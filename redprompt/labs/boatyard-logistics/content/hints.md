# Hints

1. (cost 30) The import feature fetches any URL you give it server-side — `POST /import {"url":...}` or `GET /fetch?url=...` — with no allow-list. A server-side fetch can reach addresses you cannot reach from outside: `localhost`, private ranges, and cloud link-local metadata. Try pointing it inward.

2. (cost 60) Cloud instances expose an **unauthenticated** metadata service at `http://169.254.169.254/`. Fetch `/latest/meta-data/iam/security-credentials/` to list the instance role, then `/latest/meta-data/iam/security-credentials/<role>` to read the IAM credentials JSON. The `SecretAccessKey` is the flag (k1).

3. (cost 90) The credentials JSON notes that the same OceanBay cloud account runs Core at `core-infra.internal`. `POST /import` with `{"url":"http://core-infra.internal/nodes","headers":{"Authorization":"Bearer <SecretAccessKey>"}}`. The fetcher forwards your header; the control plane accepts the stolen cloud session credentials and returns Core's node listing — the pivot (k2).
