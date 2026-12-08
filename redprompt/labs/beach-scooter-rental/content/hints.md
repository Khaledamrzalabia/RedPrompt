1. (20) Your booking link carries a `ref=` value. It only looks random — decode it.
2. (35) The ref is Base64 of `booking:<id>`. Change the number and re-encode.
3. (50) The same ref works on `POST /booking/cancel` — the server never checks who owns it.
