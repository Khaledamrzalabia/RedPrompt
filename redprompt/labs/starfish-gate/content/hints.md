# Hints

1. (cost 20) The override button is disabled in your panel — but what decides that it is disabled? Look at where the button comes from, not just at the button. View the page source and the script it loads.

2. (cost 40) The panel's own script, `/panel.js`, documents the control API. The override is a single request: `POST /api/bridge/override`. The browser never sends it for you because the button is disabled — nothing stops you from sending it yourself.

3. (cost 60) Replay the request with your operator session cookie attached: `POST /api/bridge/override` with a JSON body such as `{"open":true}`. The server checks that you are logged in. It never checks that you are an admin. That missing check is the whole bug (Broken Function-Level Authorization).
