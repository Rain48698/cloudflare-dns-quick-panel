# Cloudflare DNS 快捷面板

**在浏览器里几秒钟改完一条 Cloudflare DNS 记录，只需要一个 API 令牌。**

简体中文 | [English](README.md)

[![Release](https://img.shields.io/github/v/release/Rain48698/cloudflare-dns-quick-panel?color=f6821f&label=release)](https://github.com/Rain48698/cloudflare-dns-quick-panel/releases/latest)
[![License](https://img.shields.io/github/license/Rain48698/cloudflare-dns-quick-panel?color=f6821f)](LICENSE)
[![Stars](https://img.shields.io/github/stars/Rain48698/cloudflare-dns-quick-panel?style=social)](https://github.com/Rain48698/cloudflare-dns-quick-panel)

![Platform](https://img.shields.io/badge/platform-Edge%20%7C%20Chrome%20%7C%20Tampermonkey-f6821f)
[![ScriptCat](https://img.shields.io/badge/ScriptCat-v1.2.4-f6821f)](https://scriptcat.org/zh-CN/script-show-page/9437)
[![GreasyFork](https://img.shields.io/badge/GreasyFork-v1.2.4-f6821f)](https://greasyfork.org/zh-CN/scripts/609214)

Cloudflare 后台改一条记录，要点开域名、进 DNS、找行、编辑、保存；这个工具把这些步骤压成一个面板：搜、加、改 TTL/代理、删，点开就能做。

- **桌面**：Edge / Chrome 扩展（Manifest V3）
- **桌面 + 手机**：单文件油猴脚本，支持 Tampermonkey / ScriptCat / Violentmonkey

<img src="docs/screenshot-popup.png" alt="桌面扩展" width="760">

## 功能

- 一个 API 令牌完成配置，不需要账号密码、不开代理、不经过第三方服务器
- 域名（Zone）下拉切换，自动记住上次选择
- 按名称 / 内容搜索，按 A / AAAA / CNAME / TXT / MX 过滤
- 快速新增，表单保持打开，适合连续加多条
- 行内编辑名称、内容、TTL、是否代理、MX 优先级
- 删除二次确认（第一次点变成「确认删除」，3 秒内再点才执行）
- 代理开关自动处理 TTL 规则（A / AAAA / CNAME 开启代理时 TTL 固定为自动）
- 面板右上角直达 GitHub 仓库
- 无构建步骤、无运行时依赖、不加载远程代码

## 快速开始

### 桌面扩展（Edge / Chrome）

1. 下载 [最新 Release](https://github.com/Rain48698/cloudflare-dns-quick-panel/releases/latest) 的**安装包**（`cloudflare-dns-quick-panel-<version>.zip`，不是 `-store` 那个）并解压，或 `git clone` 本仓库
2. 打开 `edge://extensions/`（Chrome 是 `chrome://extensions/`），开启 **开发人员模式**
3. 点 **加载解压缩的扩展**，选择解压目录里的 `extension/` 文件夹
4. 打开扩展的 **扩展选项**，粘贴 API 令牌，点 **保存并验证**
5. 点工具栏图标，或按 `Alt+Shift+D`

### 油猴脚本（桌面 / 手机）

**推荐一键安装：** 装好脚本管理器后，直接点下面的链接安装，之后脚本更新会自动同步，不用手动覆盖代码。

1. 安装脚本管理器：[Tampermonkey](https://www.tampermonkey.net/)（Chrome / Edge / Firefox / Safari）、[ScriptCat 脚本猫](https://scriptcat.org/)（Chrome / Edge / Firefox，中文界面）、[Violentmonkey](https://violentmonkey.github.io/)
2. 点 **[ScriptCat 安装](https://scriptcat.org/zh-CN/script-show-page/9437)** 或 **[GreasyFork 安装](https://greasyfork.org/zh-CN/scripts/609214)** → 在管理器弹出的页面里点 **安装**
3. 在 `dash.cloudflare.com` 会自动显示橙色 **DNS** 按钮；在其他网站第一次需要从油猴菜单选 **Cloudflare DNS：启用/关闭此网站悬浮窗**，或按 `Alt+Shift+D` 启用。启用后该网站的所有页面默认显示
4. 第一次打开时填 API 令牌，可选填 Zone ID

不想用脚本站时，也可以手动安装：新建脚本，把 [`userscript/cloudflare-dns-quick.user.js`](userscript/cloudflare-dns-quick.user.js) 全文粘进去保存。

如果当前 URL 是某个域名的页面（`dash.cloudflare.com/<账号ID>/<域名>`），油猴版会自动选中那个域名；在其他网站打开时，使用上次保存的域名。

脚本会注入到所有网站，但默认隐藏，只有你为当前网站启用后才显示；打开面板前不会发起任何 API 请求。手机上通过油猴管理器菜单启用（没有键盘快捷键）。

## 令牌权限

在 [Cloudflare → API Tokens](https://dash.cloudflare.com/profile/api-tokens) → **Create Token** → **Create Custom Token** 创建。

```
Permissions:
  Zone → DNS → Edit        （必须；Zone 级的「DNS」编辑，不是「DNS 设置」）
  Zone → Zone → Read       （可选，用于列出/切换域名）
Zone Resources:
  Include → All zones      （或只选你要管理的域名）
```

- `Zone → DNS → Edit` 是 Zone 权限里的 **DNS** 行，不是账户级的 **DNS 设置**；脚本不会调用 DNS Settings。
- 有 `Zone → Zone → Read`：面板可以直接下拉切换授权域名。
- 只有 `Zone → DNS → Edit`：域名列表读不出来；手动填 **Zone ID**（域名概览页右下角「API」区域，32 位十六进制）后，增删改记录仍正常。

令牌只显示一次，粘贴时前后不要带空格。

## 手机端

| 平台 | 支持情况 | 方式 |
| --- | --- | --- |
| Android Edge | ✅ 支持扩展 | Edge 手机版有扩展商店，但只收录一部分扩展，不支持侧载；能否安装取决于商店里有没有 |
| Android Chrome | ❌ 不能装扩展 | 手机版 Chrome 没有扩展入口 |
| Android Firefox | ✅ 油猴 | 安装 Tampermonkey，导入 `.user.js` |
| Android Kiwi / Lemur 等 | ✅ 油猴，部分扩展 | 支持用户脚本，也能加载 Chrome 扩展 |
| iOS / iPadOS | ✅ 油猴 | Orion 浏览器，或 Safari 用户脚本 App |

手机端推荐油猴版：宽度 ≤700px 时自动切换成整屏面板 + 记录卡片。已按 390×844 视口验证布局和增删改查，未在真机上测试。

<img src="docs/screenshot-mobile.png" alt="手机油猴" width="330">

扩展的 popup 按桌面宽度设计（768px），即使手机浏览器能装扩展（Android Edge 的精选目录），面板也会偏挤，手机首推油猴版。

## 使用

- 桌面：点工具栏图标，或按 `Alt+Shift+D`
- 选域名 → 搜 / 筛 → 新增，或点某行的 **编辑**
- 编辑状态：改完按 **保存**，或按 `Esc` 取消
- 名称栏：`@` 表示根域名，`www` 表示 `www.<域名>`，也可以直接填完整记录名 `www.example.com`
- MX 需要填优先级；代理只对 A / AAAA / CNAME 生效
- TXT 单段超过 255 字符需要自己拆成多段，Cloudflare 会拒绝

### 支持的类型

`A`、`AAAA`、`CNAME`、`TXT`、`MX` 支持新增、编辑、删除。

`NS`、`SRV`、`CAA`、`PTR` 等类型只列出和删除，**不提供通用表单编辑**，避免提交坏数据；需要改这类记录请去 Cloudflare 后台。

## 安全

- 令牌只保存在 `chrome.storage.local`（扩展）或 `GM_setValue`（油猴）里，除了 `https://api.cloudflare.com` 不会发往任何地址
- 没有后端、没有统计、没有第三方请求
- 扩展权限只有 `storage` 和 `https://api.cloudflare.com/*`
- 建议：只授权需要的域名、只给 DNS 编辑、设置到期时间；怀疑泄露就在 Cloudflare 后台回滚
- 隐私政策：[PRIVACY.md](PRIVACY.md)

## 目录结构

```
cloudflaredns/
├── extension/                 Manifest V3 扩展
│   ├── manifest.json
│   ├── popup.html/css/js      主面板
│   ├── options.html/css/js    设置页
│   ├── api.js                 Cloudflare API 封装
│   └── icons/
├── userscript/
│   └── cloudflare-dns-quick.user.js
├── docs/                      README 截图
├── store/                     商店文案、截图、图标、提交指引
├── tools/
│   ├── make-icons.mjs
│   └── preview/               mock API + 无头浏览器测试
├── AGENTS.md
├── LICENSE
├── PRIVACY.md
├── README.md                  英文文档
└── README.zh-CN.md            本文件
```

## 开发与自测

不碰真实令牌就能跑完整 UI 测试：`tools/preview/` 里有一个 Cloudflare API mock 和三个预览页。

```bash
# 1. 起本地静态服务
python -m http.server 8765 --bind 127.0.0.1

# 2. 起一个干净的 Edge 调试实例（另开终端）
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new \
  --disable-gpu --disable-extensions --remote-debugging-port=9333 \
  --remote-allow-origins=* --user-data-dir="%TEMP%\cfdns-edge-clean" about:blank

# 3. 跑冒烟测试
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/popup-preview.html popup tools/preview/popup
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/options-preview.html options tools/preview/options

# 手机视口
VIEWPORT=390x844 CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript-mobile

# 验证真实扩展加载（Edge 启动时加 --load-extension 指向 extension/）
CDP_PORT=9333 node tools/preview/extension-check.mjs
```

更多约定和坑：见 [`AGENTS.md`](AGENTS.md)。英文文档：[`README.md`](README.md)。

## 常见错误

| 提示 | 原因 |
| --- | --- |
| `Invalid access token（9109）` | 令牌复制不完整、已删除或已过期 |
| `Authentication error（10000）` | 缺少 DNS Edit / Zone Read 权限 |
| 读取域名列表失败 / 403 | 缺 `Zone → Zone → Read`，改用手动 Zone ID |
| `Record quota exceeded` | 该套餐的 DNS 记录数到上限 |
| `Content for A record must be a valid IPv4 address` | 内容填错类型 |

改完记录一般几秒内生效；本地 DNS 缓存可能更久，可以用 `dig +short 名称 @1.1.1.1` 验证。

## Star

如果这个工具帮你省了时间，点个 ⭐ 能让更多需要它的人看到。

## License

MIT，见 [LICENSE](LICENSE)。
