# 商店审核说明 / Review notes

两个商店都可以直接复制下面的内容。

## Single purpose

```
Manage Cloudflare DNS records (list, create, update, delete) in a browser panel using an API token provided by the user.
```

## Permission justification

```
storage: Save the Cloudflare API token and UI preferences locally in the browser. The token is never sent to the developer.
https://api.cloudflare.com/*: Send zone and DNS record requests to the Cloudflare API using the token provided by the user.
```

## Data usage disclosure

| Category | Selected | Explanation |
| --- | --- | --- |
| Authentication information | Yes (transmitted to Cloudflare only) | The API token is entered by the user, stored locally, and sent only to api.cloudflare.com to authenticate requests. The developer never receives or stores it. |
| Personally identifiable information | No | — |
| Financial and payment information | No | — |
| Health information | No | — |
| Personal communications | No | — |
| Location | No | — |
| Web history | No | — |
| User activity | No | — |
| Website content | No | DNS records are user-provided and displayed locally. |

Certify: data is not sold, not used for advertising, not used for purposes unrelated to the single purpose, and not used for creditworthiness/lending.

## Remote code

```
No. All JavaScript is bundled in the extension package. There are no remote scripts, no eval, and no dynamically loaded code.
```

## Network requests

```
Only https://api.cloudflare.com
GET  /client/v4/user/tokens/verify
GET  /client/v4/zones
GET  /client/v4/zones/{zone_id}/dns_records
POST /client/v4/zones/{zone_id}/dns_records
PATCH /client/v4/zones/{zone_id}/dns_records/{record_id}
DELETE /client/v4/zones/{zone_id}/dns_records/{record_id}
```

## Review test instructions

```
This extension needs a Cloudflare API token because it performs real DNS operations. A free Cloudflare account is enough.

1. Create a token at Cloudflare → My Profile → API Tokens → Create Custom Token.
   Permissions: Zone → DNS → Edit. Zone Resources: include one test zone.
   Optional: add Zone → Zone → Read to enable the zone dropdown.
2. Install the extension. The popup initially shows a setup banner and makes no API calls.
3. Open Options, paste the token, click “Save & verify”.
4. Select the zone. Add an A record:
   name: test-review, content: 192.0.2.1, proxy: off.
5. Edit the record content to 192.0.2.2, save, then delete it (two clicks).
6. Remove the token in Options when finished.

Without a token the UI can still be reviewed: the popup shows the setup state; all DNS actions require a token by design.
```

## Privacy policy URL

```
https://github.com/Rain48698/cloudflare-dns-quick-panel/blob/main/PRIVACY.md
```

## Support / homepage

```
https://github.com/Rain48698/cloudflare-dns-quick-panel
https://github.com/Rain48698/cloudflare-dns-quick-panel/issues
```
