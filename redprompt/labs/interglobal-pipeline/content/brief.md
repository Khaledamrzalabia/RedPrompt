# InterGlobal Build Pipeline

> OceanBay runs the InterGlobal CMS build on its own CI, and — as its own logs admit — ships builds with no review gate. The CMS leans on a private package, `@interglobal/ui-kit`. The pipeline pulls packages from the company's internal registry and from the public one, and it is not careful about which it trusts.

## Scenario

A CI service builds `interglobal-cms`. For each dependency it checks the internal registry (private packages) and the public registry, then installs a version. When a package is installed, its `postinstall` step runs inside the build — with the pipeline's secrets in reach.

## Objective

Get your own code to run inside the pipeline and steal the build secret it holds.

## What you have

- `GET /project`, `GET /registry/internal?name=`, `GET|POST /registry/public?name=`.
- `POST /build` to trigger a build, `GET /collector?id=` to read exfiltrated data.

## Done when

- A build resolves your public package and runs it.
- The pipeline's build secret lands in a collector you control.
