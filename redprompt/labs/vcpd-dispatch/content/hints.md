# Hints

1. (cost 25) `POST /auth/patrol` gives you a patrol token. Connect to `ws://<host>/ws`, send `{"type":"auth","token":"..."}` first, then `{"type":"status"}` to see the warrants.

2. (cost 50) Authorization is checked only at the `auth` handshake — never again per command. The server records your role but the `override` handler only checks that the connection authenticated, not that the role is `supervisor`.

3. (cost 75) After authenticating as patrol, send `{"type":"override","warrantId":"VCPD-1986","action":"clear"}`. It is accepted and returns the dispatch key. The patrol token has no nonce or expiry, so it also replays on a brand-new connection.
