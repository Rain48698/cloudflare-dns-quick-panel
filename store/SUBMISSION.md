# Chrome Web Store / Edge Add-ons 提交包

这里放商店上架需要的文案、截图和提交步骤。扩展本体在 `extension/`。

## Edge 提交状态（2026-12-05，1.2.1）

- 状态：**正在审阅**（2026-12-05 提交，预计 7 个工作日）
- 1.2.0 审核已取消
- 1.2.1：中英双语包（`_locales/zh_CN` + `_locales/en`），语言为 中文(中国) + 英语
- 商店列表：English 与 中文(中国) 均为「已完成」（描述、徽标、2 张截图）
- 账户验证：**Authorized**
- Product ID：`651873e2-e81a-4255-a5af-ce718c48c96f`
- CRX ID：`bahehoemmmipacfnbggacnpfidgieflm`
- Store ID：`0RDCKGF2XVHZ`
- Store URL：审核通过后生成
- 审核说明：826 字符，说明需要免费 Cloudflare 账户 + Zone.DNS Edit 令牌

## 已准备

| 文件 | 用途 |
| --- | --- |
| `dist/cloudflare-dns-quick-panel-1.2.1-store.zip` | 商店上传包，`manifest.json` 在 ZIP 根目录 |
| `store/screenshots/01-main-panel.png` | 1280×800 截图（主面板） |
| `store/screenshots/02-options.png` | 1280×800 截图（设置页） |
| `store/icon-300.png` | 300×300 商店图标（Edge Partner Center 常用） |
| `store/listing-zh.md` | 中文商店文案 |
| `store/listing-en.md` | 英文商店文案 |
| `PRIVACY.md` | 隐私政策，链接用 GitHub 页面 |

隐私政策 URL：

```
https://github.com/Rain48698/cloudflare-dns-quick-panel/blob/main/PRIVACY.md
```

## 商店账号与费用

### Chrome Web Store

1. 用 Google 账号登录 <https://chrome.google.com/webstore/devconsole>
2. 首次需要注册开发者，支付一次性 **US$5**
3. 完成邮箱/身份验证后，才能创建 item 和上传

### Microsoft Edge Add-ons

1. 用 Microsoft 账号登录 <https://partner.microsoft.com/dashboard/microsoftedge/overview>
2. 注册 Partner Center（免费）
3. 完成账号验证后创建 submission

> 这两个步骤需要你的账号、支付方式和验证码。本机没有商店凭据，不能代注册或代付费。

## Chrome Web Store 提交流程

1. **New item** → 上传 `cloudflare-dns-quick-panel-1.2.0-store.zip`
2. **Store listing**
   - Name：`Cloudflare DNS 快捷面板`
   - Summary：用 `store/listing-zh.md` 的「简短说明」（≤132 字符）
   - Description：用「详细说明」
   - Category：**Developer Tools**
   - Language：Chinese (Simplified)；之后可以加 English
   - Store icon：`extension/icons/icon128.png`
   - Screenshots：上传 `store/screenshots/01-main-panel.png`、`02-mobile.png`
   - Homepage URL：`https://github.com/Rain48698/cloudflare-dns-quick-panel`
   - Support URL：`https://github.com/Rain48698/cloudflare-dns-quick-panel/issues`
3. **Privacy practices**
   - Single purpose：`Manage Cloudflare DNS records using a user-provided API token.`
   - `storage` justification：`Save the Cloudflare API token and UI preferences locally in the browser.`
   - Host permission justification：`Send DNS record requests to https://api.cloudflare.com using the token provided by the user.`
   - Data usage：按 `store/review-notes.md` 的表格填写
   - Privacy policy URL：上面的 GitHub 链接
   - 勾选 limited use / no sale / no unrelated use
4. **Test instructions**：复制 `store/review-notes.md` 的 Review test instructions
5. **Submit for review**（通常几天）

## Edge Add-ons 提交流程

1. Partner Center → **New submission** → 上传同一个 store ZIP
2. **Properties**：名称、分类 **Developer tools**、语言
3. **Store listing**：简短/详细说明、`store/icon-300.png`、两张截图、隐私政策 URL、支持 URL
4. **Age rating**：工具类，无敏感内容
5. **Privacy / data usage**：同样按 `store/review-notes.md`
6. **Submit**（通常几天）

## 上架后要补的

- README 顶部加商店徽章/链接
- Release notes 加商店链接
- 版本更新时同步改 `extension/manifest.json` 和 `userscript` 的 `@version`
- 商店包用 `manifest.json` 在根目录的 ZIP；GitHub 安装包用包含 `extension/` 文件夹的 ZIP，两者不要混用
