# Cloudflare DNS Quick Panel

**Edit Cloudflare DNS records from your browser in seconds — with a single API token.**

English | [简体中文](README.zh-CN.md)

[![Release](https://img.shields.io/github/v/release/Rain48698/cloudflare-dns-quick-panel?color=f6821f&label=release)](https://github.com/Rain48698/cloudflare-dns-quick-panel/releases/latest)
[![License](https://img.shields.io/github/license/Rain48698/cloudflare-dns-quick-panel?color=f6821f)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Rain48698/cloudflare-dns-quick-panel?style=social)](https://github.com/Rain48698/cloudflare-dns-quick-panel)

![Platform](https://img.shields.io/badge/platform-Edge%20%7C%20Chrome%20%7C%20Tampermonkey-f6821f)
[![ScriptCat](https://img.shields.io/badge/ScriptCat-v1.2.4-f6821f)](https://scriptcat.org/zh-CN/script-show-page/9437)
[![GreasyFork](https://img.shields.io/badge/GreasyFork-v1.2.4-f6821f)](https://greasyfork.org/zh-CN/scripts/609214)

Cloudflare's dashboard makes you drill into a zone, open DNS, find the row, edit it, and save — every time. This tool keeps the record list one click away: search, add, edit TTL/proxy, delete, all in one panel.

- **Desktop:** Edge / Chrome extension (Manifest V3)
- **Desktop + mobile:** single-file userscript for Tampermonkey / ScriptCat / Violentmonkey

<img src="docs/screenshot-popup.png" alt="Desktop extension" width="760">

## Features

- One API token — no account password, no proxy, no third-party server
- Zone switcher; remembers the last selected zone
- Search by name/content, filter by A / AAAA / CNAME / TXT / MX
- Quick add, with the form staying open for batch edits
- Inline edit: name, content, TTL, proxy, MX priority
- Two-step delete (click once to arm, again to confirm)
- Proxy/TTL rules handled automatically (proxied A/AAAA/CNAME uses auto TTL)
- Direct GitHub link inside the panel
- No build step, no runtime dependencies, no remote code

## Quick start

### Desktop extension (Edge / Chrome)

1. Download the [latest release](https://github.com/Rain48698/cloudflare-dns-quick-panel/releases/latest) **install zip** (`cloudflare-dns-quick-panel-<version>.zip`, not the `-store` one) and unzip it, or `git clone` this repo.
2. Open `edge://extensions/` (Chrome: `chrome://extensions/`) and enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder from the unzipped package.
4. Open the extension's **Options**, paste your API token, click **Save & verify**.
5. Click the toolbar icon, or press `Alt+Shift+D`.

### Userscript (desktop and mobile)

**One-click install (recommended):** after installing a userscript manager, install from the link below — future script updates sync automatically, no need to paste code again.

1. Install a manager: [Tampermonkey](https://www.tampermonkey.net/) (Chrome / Edge / Firefox / Safari), [ScriptCat](https://scriptcat.org/) (Chrome / Edge / Firefox), or [Violentmonkey](https://violentmonkey.github.io/).
2. Click **[Install on ScriptCat](https://scriptcat.org/zh-CN/script-show-page/9437)** or **[Install on GreasyFork](https://greasyfork.org/zh-CN/scripts/609214)**, then confirm **Install** in the manager's page.
3. On `dash.cloudflare.com` the orange **DNS** button appears automatically. On any other site, enable it once from the userscript menu (**Cloudflare DNS：启用/关闭此网站悬浮窗**) or press `Alt+Shift+D`. After that, it appears on every page of that site.
4. Enter your API token on first open. Optionally paste a Zone ID.

Manual alternative: create a new script and paste the full contents of [`userscript/cloudflare-dns-quick.user.js`](userscript/cloudflare-dns-quick.user.js).

The userscript auto-selects the zone when the current URL is a zone page (`dash.cloudflare.com/<account>/<zone>`). On other sites it opens the panel with your saved/default zone.

The script is injected on every site but stays hidden until you enable that site. No API calls are made until you open the panel. On mobile, use the userscript manager menu to enable a site (there is no keyboard shortcut).

## API token

Create a **Custom Token** at [Cloudflare → API Tokens](https://dash.cloudflare.com/profile/api-tokens) → **Create Token** → **Create Custom Token**.

```
Permissions:
  Zone → DNS → Edit        (required; the zone-level DNS row, not Account DNS Settings)
  Zone → Zone → Read       (optional; lets the panel list/switch zones)
Zone Resources:
  Include → All zones      (or only the zones you manage)
```

- `Zone → DNS → Edit` is the **DNS** row under Zone permissions — not **DNS Settings** (Account DNS Settings). The script never uses DNS Settings.
- With `Zone → Zone → Read`: the panel lists and switches authorized zones.
- With only `Zone → DNS → Edit`: the zone list cannot be loaded; paste the **Zone ID** manually (32 hex, shown in the zone overview page under "API"). Adding, editing, and deleting records still work.

The token is shown only once; paste it without leading/trailing spaces.

## Mobile

| Platform | Support | How |
| --- | --- | --- |
| Android Edge | ✅ Extension | Edge mobile has an extension store, but only a curated subset — no sideloading, so availability depends on the catalog |
| Android Chrome | ❌ No extension support | Chrome mobile has no extension UI |
| Android Firefox | ✅ Userscript | Install Tampermonkey, import the `.user.js` |
| Android Kiwi / Lemur etc. | ✅ Userscript; some extensions | Supports userscripts, and can load Chrome extensions |
| iOS / iPadOS | ✅ Userscript | Orion browser, or a Safari userscript app |

The userscript is the recommended mobile path. At ≤700px it switches from a floating panel to a full-screen panel with record cards. The layout was verified at a 390×844 viewport (not on a physical device).

<img src="docs/screenshot-mobile.png" alt="Mobile userscript" width="330">

The extension popup is sized for desktop (768px). Even where a mobile browser can install it (Edge Android's curated catalog), the popup is cramped — the userscript is the mobile path.

## Usage

- Desktop: toolbar icon or `Alt+Shift+D`
- Select a zone → search/filter → add a record or click **Edit** on a row
- While editing: **Save** to submit, `Esc` to cancel
- Name field: `@` for the apex, `www` for `www.<zone>`, or a full record name (`www.example.com`)
- MX records require a priority; proxying only applies to A / AAAA / CNAME
- TXT strings longer than 255 characters must be split; Cloudflare rejects a single longer string

### Supported record types

`A`, `AAAA`, `CNAME`, `TXT`, `MX` can be created, edited, and deleted.

`NS`, `SRV`, `CAA`, `PTR`, and other types are listed but **delete-only** — the generic form does not edit them, to avoid sending invalid data. Edit those in the Cloudflare dashboard.

## Security

- The token is stored only in `chrome.storage.local` (extension) or `GM_setValue` (userscript); it never leaves the browser except to `https://api.cloudflare.com`
- No backend, no telemetry, no third-party requests
- Extension permissions: `storage` and `https://api.cloudflare.com/*`
- Recommended: restrict the token to the zones you need, use DNS Edit only, set an expiry date, and revoke it in Cloudflare if it leaks
- Privacy policy: [PRIVACY.md](PRIVACY.md)

## Project structure

```
cloudflaredns/
├── extension/                 Manifest V3 extension
│   ├── manifest.json
│   ├── popup.html/css/js      main panel
│   ├── options.html/css/js    settings page
│   ├── api.js                 Cloudflare API wrapper
│   └── icons/
├── userscript/
│   └── cloudflare-dns-quick.user.js
├── docs/                      README screenshots
├── store/                     store listing copy, screenshots, icon, submission guide
├── tools/
│   ├── make-icons.mjs
│   └── preview/               mock API + headless browser tests
├── AGENTS.md
├── LICENSE
├── PRIVACY.md
├── README.md                  this file
└── README.zh-CN.md
```

## Development

All UI logic can be tested without a real token. `tools/preview/` contains a mocked Cloudflare API and three preview pages.

```bash
# 1. Serve the repo
python -m http.server 8765 --bind 127.0.0.1

# 2. Start a clean headless Edge with CDP (separate terminal)
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new \
  --disable-gpu --disable-extensions --remote-debugging-port=9333 \
  --remote-allow-origins=* --user-data-dir="%TEMP%\cfdns-edge-clean" about:blank

# 3. Run the smoke tests
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/popup-preview.html popup tools/preview/popup
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/options-preview.html options tools/preview/options

# Mobile viewport
VIEWPORT=390x844 CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript-mobile

# Verify the real unpacked extension (Edge launched with --load-extension)
CDP_PORT=9333 node tools/preview/extension-check.mjs
```

More details and gotchas: [`AGENTS.md`](AGENTS.md). Chinese docs: [`README.zh-CN.md`](README.zh-CN.md).

## Common errors

| Message | Cause |
| --- | --- |
| `Invalid access token (9109)` | Token copied incompletely, revoked, or expired |
| `Authentication error (10000)` | Missing DNS Edit / Zone Read permission |
| Zone list fails / 403 | No `Zone → Zone → Read`; use a manual Zone ID |
| `Record quota exceeded` | DNS record limit for the plan |
| `Content for A record must be a valid IPv4 address` | Wrong content for the record type |

Changes usually propagate within seconds; local DNS caches may take longer. Check with `dig +short NAME @1.1.1.1`.

## Star

If this saves you a few clicks, a ⭐ helps other Cloudflare users find it.

## License

MIT — see [LICENSE](LICENSE).
