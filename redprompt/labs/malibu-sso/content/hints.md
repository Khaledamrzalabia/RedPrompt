# Hints

1. (cost 25) Sign in with the demo staff account. The home page and `/oauth/debug/client` give you the client id, the client secret and the list of scopes that exist — including `casino:vault`.

2. (cost 50) **Scope.** The authorize endpoint grants whatever `scope` you ask for; it never checks that your account is entitled to it. Request `scope=casino:vault`, exchange the code at `/oauth/token`, and call `/api/casino/vault` with `Authorization: Bearer <token>`.

3. (cost 75) **redirect_uri.** The redirect check is `redirect_uri.startsWith("https://casino.malibu-club.vc")`. A host such as `casino.malibu-club.vc.evilcollector.test` passes that test, and the SSO sends your authorization code there.
