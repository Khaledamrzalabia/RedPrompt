1. (20) Open your browser's cookie storage after signing in. Is that value encrypted — or just encoded?
2. (35) Decode it (Base64). Which field decides what you're allowed to see? Change it and encode it back.
3. (50) Bonus: the legacy mobile API /api/legacy/me takes JWTs. What does `alg: none` mean to a sloppy library? Then try the same trick on /api/staff/export — what changes?
