# Store listing (English)

## Name

```
Cloudflare DNS Quick Panel
```

## Short description (≤132 chars)

```
Manage Cloudflare DNS with one API token: search, add, edit, delete records, proxy and TTL. Open source.
```

## Detailed description

```
Stop clicking through the Cloudflare dashboard to change one DNS record. This extension puts the record list in your toolbar: click the icon, then search, add, edit, or delete — all in one panel.

FEATURES
• One Cloudflare API token — no account password
• Zone switcher with remembered selection
• Search by name/content; filter by A, AAAA, CNAME, TXT, MX
• Quick add with the form staying open for batch edits
• Inline edit: name, content, TTL, proxy, MX priority
• Two-step delete guard
• Proxy/TTL rules handled automatically
• Follows the system dark mode
• No build step, no backend, no analytics

HOW TO USE
1. Cloudflare → My Profile → API Tokens → Create Custom Token
2. Permissions: Zone → DNS → Edit; optionally add Zone → Zone → Read
3. Open the extension options, paste the token, click “Save & verify”
4. Pick a default zone, then click the toolbar icon

TOKEN PERMISSIONS
Required: Zone → DNS → Edit (the zone-level DNS row — not Account DNS Settings)
Optional: Zone → Zone → Read
With DNS-only permission, you can paste the Zone ID (32 hex characters) manually in the options page.

CREATE A TOKEN
https://dash.cloudflare.com/profile/api-tokens

PRIVACY
• The token is stored locally in chrome.storage.local
• Requests go directly to https://api.cloudflare.com — no backend, no relay
• No telemetry, no ads, no remote code
• Remove the extension or clear the token to delete local data

OPEN SOURCE
https://github.com/Rain48698/cloudflare-dns-quick-panel
MIT License

This is an unofficial third-party tool and is not affiliated with Cloudflare, Inc.
```

## Category

Developer Tools

## Language

English; Chinese (Simplified) can be added as an additional locale

## Keywords

cloudflare, dns, dns manager, api token, developer tools
