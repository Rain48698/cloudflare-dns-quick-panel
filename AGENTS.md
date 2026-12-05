# AGENTS.md

本文件是给 ZCode / AI agent 的工作区说明，用户文档见 `README.md`。

## 项目是什么

Cloudflare DNS 快捷面板：用单个 Cloudflare API 令牌管理 DNS 记录，两套实现共用同一套 API 语义。

- `extension/`：Manifest V3 扩展（桌面 Edge / Chrome；Android Edge 内置扩展商店只收录部分扩展，不能侧载）。无构建步骤，原生 ES module。
- `userscript/cloudflare-dns-quick.user.js`：单文件油猴脚本，注入到所有网站但默认隐藏；通过油猴菜单或 `Alt+Shift+D` 按站点启用，启用后该域名所有页面默认显示。`dash.cloudflare.com` 默认启用。
- `tools/preview/`：Cloudflare API mock + CDP 冒烟测试；`tools/make-icons.mjs` 生成图标。
- `docs/`：README 截图。`dist/`：打包 zip（gitignored，作为 release / store 资产）。
- `README.md`：安装、令牌权限、手机端、常见错误。

GitHub: `Rain48698/cloudflare-dns-quick-panel`，MIT。

## 常用命令

```bash
# 语法检查（改完所有 JS 都跑）
node --check extension/popup.js

# 生成图标
node tools/make-icons.mjs

# 本地预览 + 测试：先起静态服务
python -m http.server 8765 --bind 127.0.0.1

# 另开终端，起干净的 Edge（不要用 9222，见下方 gotchas）
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new \
  --disable-gpu --disable-extensions --remote-debugging-port=9333 \
  --remote-allow-origins=* --user-data-dir="%TEMP%\cfdns-edge-clean" about:blank

# 桌面 UI 测试
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/popup-preview.html popup tools/preview/popup
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/options-preview.html options tools/preview/options

# 手机视口
VIEWPORT=390x844 CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript-mobile

# 真实扩展加载（Edge 启动参数加 --load-extension 和 --disable-extensions-except，都指向 extension/）
CDP_PORT=9333 node tools/preview/extension-check.mjs

# 打包（在仓库根目录执行）
powershell -NoProfile -Command "Compress-Archive -Path 'extension\*' \
  -DestinationPath 'dist\cloudflare-dns-quick-panel-<version>.zip' -Force"
```

## 架构与修改规则

- 无构建链路、无运行时依赖。扩展页面直接 `fetch` 到 `https://api.cloudflare.com`，靠 `host_permissions` 放行；不要引入后端、CDN 或远程脚本（MV3 也不允许）。
- `extension/api.js` 是唯一的 API 封装（分页、错误归一化）；油猴版在脚本内联了等价逻辑。改错误格式时两边一起改。
- 令牌只存 `chrome.storage.local` / `GM_setValue`。不要上传、记录或写进仓库。
- 可编辑类型固定为 `A / AAAA / CNAME / TXT / MX`（`EDITABLE`）。NS / SRV / CAA / PTR 只列出和删除，避免用通用表单 PATCH 出坏数据。
- 新增记录类型要同步改：`popup.html` 的 `#newType` 下拉、`popup.js` 的 `PLACEHOLDERS` / `EDITABLE` / `PROXYABLE`、油猴脚本顶部同名常量，必要时补 `priority` 之类的字段。
- 代理只对 A / AAAA / CNAME 生效；开启代理时 TTL 必须为 1（自动），UI 会禁用 TTL。
- DNS 内容来自远端，渲染一律 `textContent` / DOM API。禁止把 `record.content`、`record.name` 拼进 `innerHTML`（TXT 可以含 HTML）。
- 手机布局断点：扩展 popup `@media (max-width: 640px)`，油猴面板 `@media (max-width: 700px)`，都是「隐藏表头 + 记录卡片」。桌面布局不要动到断点外。
- 版本号：扩展版本跟 `extension/manifest.json` 和商店包 / release zip；userscript 版本跟 `@version` 和 ScriptCat。两者允许不同步（脚本全站版更新不一定重发扩展）。

## 商店发布

- **商店包**：`dist/cloudflare-dns-quick-panel-<version>-store.zip`，`manifest.json` 必须在 ZIP 根目录。
- **GitHub 安装包**：`dist/cloudflare-dns-quick-panel-<version>.zip`，里面包含 `extension/` 文件夹，两者不要混用。
- **商店资产**：`store/icon-300.png`、`store/screenshots/01-main-panel.png`、`02-options.png`（1280×800）、`store/listing-zh.md`、`store/listing-en.md`、`store/review-notes.md`。
- **隐私政策**：`PRIVACY.md`，商店里用 GitHub blob URL。
- **提交步骤**：`store/SUBMISSION.md`。
- **Edge 状态（2026-12-05）**：商店 1.2.1 正在审阅；GitHub `extension/` 已到 1.2.2（令牌权限文案 + 创建令牌链接），待 1.2.1 审核结束后再提交商店更新。Product ID `651873e2-e81a-4255-a5af-ce718c48c96f`，CRX ID `bahehoemmmipacfnbggacnpfidgieflm`，Store ID `0RDCKGF2XVHZ`。详情见 `store/SUBMISSION.md`。
- **ScriptCat 状态**：userscript 已发布到 <https://scriptcat.org/zh-CN/script-show-page/9437>（v1.2.4 按站点启用，`@match *://*/*`，`GM_registerMenuCommand`，MIT）。
- **GreasyFork 状态**：userscript 已发布到 <https://greasyfork.org/zh-CN/scripts/609214>（v1.2.4，适用所有网站，MIT）。
- **Chrome 状态**：未提交。Chrome Web Store 需要一次性 US$5 开发者注册，用户决定暂不上架。
- **后续更新**：Partner Center → Edge → 选中扩展 → 更新 → 上传新的 `-store.zip` → 填认证说明 → Publish。
- **账号 / 费用**：Edge 用 Microsoft Partner Center（免费），本次已通过用户已登录的 Edge 完成注册；Chrome 未做。
- **审核**：商店提交时把 `store/review-notes.md` 的 test instructions、权限说明、数据使用表粘进去；扩展需要用户自己的 Cloudflare 令牌才能操作真实 DNS。
- **商店文件上传 gotcha**：Browser Use 的 Edge 后端不支持原生 file chooser。可在页面内 `fetch` 本地 `127.0.0.1` 只读 CORS 服务里的文件，构造 `File` + `DataTransfer` 赋给 `input[type=file]`，再 `dispatchEvent(new Event('change', {bubbles:true}))`。各区块的 file input 没有 id、顺序可能变化；用祖先 `<screenshots>` 标签或祖先文本定位，别把截图传到徽标控件。

## GitHub 同步（硬性要求）

- 本仓库必须始终与本地工作区同步：每次改代码、文档、商店文案、release notes 后，执行 `git add` / `git commit` / `git push`。
- 收尾前确认 `git status` 干净，且 `git rev-parse HEAD` 与 `git rev-parse origin/main` 一致。
- 上架或改版后，把新链接、新版本同步到 README、AGENTS 和对应 release notes。

## 测试与 gotchas

- **不要连 9222**：本机常有常驻 Edge 调试实例，会跑到用户正在用的浏览器里。测试用 9333 + 独立 `--user-data-dir`。
- `tools/preview/popup-preview.html` 和 `options-preview.html` 是复制 `extension/` 的 HTML 模板。改这两个页面（文案、class、id）时要同步预览页，否则测试看到的是旧 DOM。
- 测试脚本已开 `Network.setCacheDisabled`；如果手工改预览后截图仍旧，先确认缓存。
- Node 在 Windows 下把 `/tmp/...` 解析成 `D:\tmp\...`，而 Git Bash 的 `/tmp` 是另一个目录。测试输出用项目内相对路径，或 `cygpath -m` 转路径。
- Chrome/Edge popup 最大高度约 600px。新增表单打开 + 记录多时注意 `table-wrap` 的 `max-height`。
- 预览页里的 `mock-token` 是假令牌；不要替换成真实令牌提交。
- 预览测试的 `userscript-preview.html` 在 GM store 里预置 `cfEnabledSites: ['127.0.0.1']`，否则按站点开关会默认隐藏 UI，smoke test 会找不到 pill；脚本还需要 stub `GM_registerMenuCommand` 来测试启用/关闭。
- 最终发布前跑 `extension-check.mjs`，它会真实加载 `extension/` 并检查 manifest 错误/警告和 popup 初始化。
- 发布流程：改版本号（manifest + userscript `@version`）→ `node --check` → 跑桌面 + 手机测试 → 重建 GitHub 安装包 + store 包 → `git commit` → `gh release create` → 上传两个 zip。商店包另走 `store/SUBMISSION.md`。

## 文档

- `README.md`：英文主文档（安装、令牌权限、手机端、常见错误、开发测试）。
- `README.zh-CN.md`：中文文档，与英文版结构保持一致。
- `PRIVACY.md`：隐私政策，商店审核用。
- `store/SUBMISSION.md`：Chrome Web Store / Edge Add-ons 提交指引。
- `store/RELEASE-NOTES.md`：GitHub Release 说明源文件，用 `gh release edit <tag> --notes-file store/RELEASE-NOTES.md` 同步。
- `LICENSE`：MIT。
- 本文件：agent / 贡献者工作区说明。
- 改安装步骤、权限、手机端支持时，两份 README 和 release notes 要一起更新。
