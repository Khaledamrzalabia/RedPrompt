# Hints

1. (cost 25) `POST /login` gives you an RS256 token with `role=driver`. The admin console needs `dispatcher` or `admin`. The key that verifies tokens is **public** — it is at `/jwks.json`. Ask why a *public* key is enough to verify but should never be enough to sign.

2. (cost 50) The verifier reads the algorithm from the token's own header. If you present `alg: HS256`, it verifies the signature as an HMAC. What secret does it use? The only key it has — the RSA public key you just downloaded.

3. (cost 75) Build `{"alg":"HS256","typ":"JWT"}` and `{"sub":"driver-77","role":"admin"}`, base64url-encode both, and compute `HMAC-SHA256(header + "." + payload)` with the **exact PEM text** of the public key as the secret. Send `header.payload.signature` as the Bearer token.
