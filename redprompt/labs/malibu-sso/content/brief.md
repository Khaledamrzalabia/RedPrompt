# Malibu Club Single Sign-On

> You have a plain staff login at OceanBay — `d.ward@oceanbay.systems`. The Malibu Club casino portal trusts OceanBay's SSO to say who may open the vault. Two small shortcuts in that SSO let an ordinary employee tell it what they are allowed to do.

## Scenario

The Malibu Club runs its casino portal behind OceanBay's OAuth 2.0 single sign-on. The portal starts a standard authorization-code flow: `/oauth/authorize` issues a code to a registered redirect, and `/oauth/token` exchanges it for an access token whose **scope** decides what you can reach. The nightly vault float is behind the `casino:vault` scope.

## Objective

1. Read the Malibu vault floor key with your ordinary employee account.
2. Make the SSO hand an authorization code to a redirect target it never registered.

## What you have

- A staff login: `d.ward@oceanbay.systems` / `malibu77`.
- The casino portal's own client details are echoed at `/oauth/debug/client` to any signed-in employee.

## Done when

- `GET /api/casino/vault` returns the floor key.
- The authorization server issues a code to a host other than `casino.malibu-club.vc`.
