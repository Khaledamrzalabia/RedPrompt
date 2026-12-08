# Starfish Island Bridge Control

> The editor session you lifted from the beach blog was pre-authorised on the city's civic cloud, and the same OceanBay staff log listed a municipal operator account for the Starfish Island drawbridge: `j.reyes@vicebeach.gov`. The bridge to the mainland answers to a web panel now. The panel will let an operator sign in — it just will not show them the override. Find out whether "will not show" is the same thing as "will not let".

## Scenario

The Starfish Island drawbridge is run from a small operations panel hosted on OceanBay's civic cloud. Municipal operators sign in to watch the gate state and the day's scheduled openings. A manual override — forcing the gate open outside the schedule — is meant for bridge-control administrators only.

You have a working **operator** account (not an administrator). When you sign in, the panel hides the override control from you and tells you it is "restricted to bridge-control administrators."

## Objective

Open the bridge gate with your operator account, even though the interface says you are not allowed to. Prove that the restriction exists only in the page, not in the server.

## What you have

- An operator sign-in at `/login` and the credentials `j.reyes@vicebeach.gov` / `bridge2024`.
- The operator panel at `/dashboard`.

## Done when

- The drawbridge status reads **OVERRIDE — GATE OPEN**, triggered by your operator account.
