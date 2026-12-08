# Customs Clearance

> The shipping papers keep mentioning a "Core node." You followed OceanBay's freight into the port; now you reach the customs office that clears every declaration. It parses the XML you submit — and it parses it the old, dangerous way, trusting whatever document type you declare. The office never shows you the parsed result, so you will have to make the parser talk to you out of band. Once it will fetch any URL you name, the sealed customs key is one file read away — and so is Core's own document registry.

## Scenario

`POST /declare` accepts a shipping declaration as XML and resolves its `DOCTYPE` and external entities (XXE). The response never echoes the parsed document, so in-band extraction fails — the attack has to be **out-of-band**: an external DTD defines a nested parameter entity that reads a resource and smuggles it into a URL the parser then fetches. Because the range has no outbound internet, the portal hosts a built-in OOB sandbox that stands in for your own server.

## Objective (two stages)

1. **OOB XXE file read (k1).** Exfiltrate the customs signing key (`file:///srv/customs/secret.key`) through an external DTD + collector, since the server stays blind.
2. **SSRF pivot (k2).** Point the same out-of-band mechanism at the internal-only host `core-registry.internal` — reaching Core's document registry from a public declaration form.

## What you have

- The sink: `POST /declare` (Content-Type `application/xml`).
- OOB sandbox: `PUT /oob/dtd` (served as `http://attacker.oob.internal/evil.dtd`) and `GET /oob/log` (the collector `http://collector.oob.internal/log`).

## Done when

- The collector receives the customs key, and the parser reaches `core-registry.internal`, pivoting a public customs form into Core's internal registry.
