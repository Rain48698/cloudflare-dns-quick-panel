# Privacy Policy — Cloudflare DNS Quick Panel

Last updated: 2026-12-05

Cloudflare DNS Quick Panel ("the extension", "the userscript") is an open-source client for the Cloudflare API. It is **not affiliated with Cloudflare, Inc.**

## What data is processed

- **Cloudflare API token** — entered by you and stored locally in your browser (`chrome.storage.local` for the extension, `GM_setValue` for the userscript).
- **DNS record data** — fetched from `https://api.cloudflare.com` using your token and displayed in the panel. It is not stored on any server operated by the developer.

## How data is used

- The token is sent only to `https://api.cloudflare.com` to authenticate requests you initiate (list zones, list/create/update/delete DNS records).
- The token and DNS data are never sent to the developer, analytics services, advertising networks, or any third party other than Cloudflare.
- The extension has no backend, no telemetry, no analytics, no cookies, and loads no remote code.

## Data sharing

No data is sold, rented, or shared by the developer. Requests go directly from your browser to Cloudflare, subject to Cloudflare's own privacy policy.

## Data retention and deletion

- The token remains in local browser storage until you clear it in the extension options or remove the extension/userscript.
- DNS records are not stored locally beyond the in-memory list shown in the panel.
- Uninstalling the extension or deleting the userscript removes all locally stored data.

## Permissions

- `storage` — save the API token and UI preferences locally.
- `https://api.cloudflare.com/*` — call the Cloudflare API with the token you provide.

## Children

The extension is a developer/administrative tool and is not directed at children.

## Changes

Updates to this policy will be published in this file with a new "last updated" date.

## Contact

Open an issue at <https://github.com/Rain48698/cloudflare-dns-quick-panel/issues>.
