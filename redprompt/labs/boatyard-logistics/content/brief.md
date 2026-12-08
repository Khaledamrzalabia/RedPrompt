# Boatyard Logistics

> Chapter three. The mainland is open and you are following OceanBay's "operations" into the port. Boatyard Logistics imports partner shipping manifests by fetching a URL you hand it — a small convenience feature. But the box it runs on is rented from OceanBay's cloud, and that fetcher will reach anything the server can reach, including the one address that hands out the machine's own cloud keys. Those keys do not just belong to a shipping company. They belong to the account that runs Core.

## Scenario

The site imports a manifest from a partner URL by fetching it **server-side**. The fetcher has no allow-list and does not block internal or link-local hosts. The node runs on OceanBay's managed cloud, so the cloud **instance metadata service** (IMDS, `169.254.169.254`) is reachable from the server — and it hands out the instance's IAM credentials with no authentication. Those credentials authenticate to Core's internal cloud control plane.

## Objective (two stages)

1. **SSRF to metadata (k1).** Make the import fetcher read `http://169.254.169.254/latest/meta-data/iam/security-credentials/<role>` and recover the IAM credentials. The `SecretAccessKey` is the flag.
2. **Pivot into Core's cloud account (k2).** Replay the stolen `SecretAccessKey` as a `Bearer` token through the same fetcher against `http://core-infra.internal/` to authenticate to the control plane that runs Core.

## What you have

- The import sink: `POST /import {"url":"...","headers":{...}}` (headers are forwarded to the fetched request) and `GET /fetch?url=...`.
- The intended partner source: `https://partners.boatyard.internal/manifest`.

## Done when

- You authenticate to `core-infra.internal` with the credentials stolen from metadata, pivoting from a public import feature into the cloud account that hosts Core.
