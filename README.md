# Cloudflare DNS 快捷面板

一个只依赖「Cloudflare API 令牌」的 DNS 记录快速管理工具，两套实现：

GitHub: <https://github.com/Rain48698/cloudflare-dns-quick-panel> · License: MIT

| 目录 | 形态 | 适用 |
| --- | --- | --- |
| `extension/` | Edge / Chrome 扩展（Manifest V3） | 桌面推荐，随时点图标或按 `Alt+Shift+D` 打开 |
| `userscript/cloudflare-dns-quick.user.js` | 油猴单文件脚本 | 桌面 / 手机，用 Tampermonkey / Violentmonkey |

功能一致：

- 一个 API 令牌完成配置，不需要账号密码、不需要开代理、不经过第三方服务器
- 域名（Zone）下拉切换，自动记住上次选择
- DNS 记录列表，按名称 / 内容搜索，按类型过滤（A、AAAA、CNAME、TXT、MX）
- 快速新增记录，连续添加不用反复开表单
- 行内编辑：名称、内容、TTL、是否代理、MX 优先级
- 删除二次确认（第一次点变成「确认删除」，3 秒内再点才执行）
- 代理开关自动处理 TTL 规则（A / AAAA / CNAME 打开代理时 TTL 固定为自动）

## 界面

桌面扩展：

![桌面扩展](docs/screenshot-popup.png)

手机油猴（390×844）：

![手机油猴](docs/screenshot-mobile.png)

## 一个令牌够不够

够。扩展只需要一个 Cloudflare API Token。

推荐最小权限：

```
Permissions:
  Zone → DNS → Edit        （必须）
  Zone → Zone → Read       （可选，用于自动列出域名）
Zone Resources:
  Include → All zones      （或只选你要管理的域名）
```

- 有 `Zone → Zone → Read`：面板里可以直接下拉切换所有授权域名。
- 只有 `Zone → DNS → Edit`：域名列表读不出来，但可以在设置页手动填 **Zone ID**（Cloudflare 域名概览页右下角「API」区域，32 位十六进制）。填了 Zone ID 同样能增删改记录。

## 装扩展（Edge）

1. 打开 `edge://extensions/`
2. 打开左下角「开发人员模式」
3. 点「加载解压缩的扩展」，选择本仓库的 `extension/` 目录
4. 工具栏固定「Cloudflare DNS 快捷面板」
5. 在扩展详情里点「扩展选项」，粘贴 API 令牌，点「保存并验证」
6. 选择默认域名，保存

Chrome 一样，地址换成 `chrome://extensions/`，开启「开发者模式」→「加载已解压的扩展程序」。

也可以在 [Releases](https://github.com/Rain48698/cloudflare-dns-quick-panel/releases) 下载打包 zip，解压后选择里面的 `extension/` 目录。

## 创建 API 令牌

1. 登录 <https://dash.cloudflare.com/>
2. 右上角头像 → **My Profile** → **API Tokens** → **Create Token**
3. 选 **Create Custom Token**
4. 按上面的权限表勾选
5. （建议）设置到期时间；需要的话加 IP 白名单
6. **Continue to summary** → **Create Token**，复制令牌

令牌只显示一次。粘贴到扩展设置页时前后不要带空格。

## 装油猴脚本

1. 安装 Tampermonkey 或 Violentmonkey
2. 新建脚本，把 `userscript/cloudflare-dns-quick.user.js` 全文粘进去，保存
3. 打开 <https://dash.cloudflare.com/>，右下角出现橙色「DNS」按钮
4. 点开，第一次会要求填令牌和（可选的）Zone ID
5. 面板里可以点齿轮随时改令牌 / 手动 Zone ID

油猴版特点：在控制台内直接开面板，如果当前 URL 是某个域名的页面（`dash.cloudflare.com/<账号ID>/<域名>`），打开时会自动选中那个域名。

## 手机端

| 平台 | 能否使用 | 方式 |
| --- | --- | --- |
| Android Chrome / Edge | ❌ 不能装这个扩展 | 手机版 Chromium 不支持扩展 |
| Android Firefox | ✅ 油猴 | 安装 Tampermonkey 后导入 `userscript/cloudflare-dns-quick.user.js` |
| Android Kiwi / Lemur 等 | ✅ 油猴，部分扩展 | 支持用户脚本，也能加载 Chrome 扩展，但 popup 体验不如油猴 |
| iOS / iPadOS | ✅ 油猴 | Orion 浏览器，或 Safari 的用户脚本 App |

手机端推荐油猴版：

- 面板在 ≤700px 自动切换成整屏 + 记录卡片布局，域名、类型、内容、代理、TTL、操作都可见
- 桌面端仍然是右下角浮窗
- 已按 390×844 视口验证新增、编辑、删除、搜索、过滤
- 扩展的 popup 是桌面尺寸（768px），且手机 Chromium 装不了扩展，不建议作为手机方案

手机端配置方式一样：第一次打开面板粘贴令牌；令牌只有 DNS 权限时在齿轮里填 Zone ID。

## 使用

- 扩展：点工具栏图标，或按 `Alt+Shift+D`
- 选域名 → 搜 / 筛 → 新增或点某行的「编辑」
- 编辑状态下：改内容后按「保存」，或按 `Esc` 取消
- 新增 A 记录只填两部分：名称（`@` 表示根域名，`www` 表示 `www.域名`）和 IP
- 名称也可以直接填完整记录名（`www.example.com`），不会被重复拼后缀

### 支持的类型

`A`、`AAAA`、`CNAME`、`TXT`、`MX`。

- MX 需要填优先级
- 代理（橙云）只对 A / AAAA / CNAME 生效
- TXT 单段超过 255 字符时 Cloudflare 会拒绝，需要自己拆成多段
- SRV / CAA / NS / PTR 等类型不做表单编辑，列表里只提供删除；需要改的话去 Cloudflare 后台，或自行在 `popup.html` 的类型下拉（油猴版是顶部的 `TYPE_CHOICES` / `PLACEHOLDERS`）里扩展

## 安全

- 扩展用 `chrome.storage.local`，油猴用 `GM_setValue`，令牌只存在本机浏览器里
- 所有请求直连 `https://api.cloudflare.com`，没有中转服务
- 扩展声明的权限只有 `storage` 和 `https://api.cloudflare.com/*`
- 建议：令牌只授权需要的域名、只给 DNS 编辑、设置到期时间；怀疑泄露就去 Cloudflare 后台回滚

## 目录结构

```
cloudflaredns/
├── extension/
│   ├── manifest.json      MV3 清单
│   ├── popup.html/css/js  主面板
│   ├── options.html/css/js 设置页
│   ├── api.js             Cloudflare API 封装（分页、错误处理）
│   └── icons/             图标
├── userscript/
│   └── cloudflare-dns-quick.user.js
├── tools/
│   ├── make-icons.mjs     重新生成图标
│   └── preview/           本地 mock API + 无头浏览器冒烟测试
├── docs/                  README 截图
├── LICENSE
├── AGENTS.md              ZCode / AI agent 工作区说明
└── README.md
```

## 开发与自测

改完代码可以在不碰真实令牌的情况下跑一遍 UI 冒烟测试：`tools/preview/` 里有一个 Cloudflare API mock 和三个预览页，会跑新增、编辑、删除、搜索、过滤、设置页保存等流程。

```bash
# 1. 起本地静态服务
python -m http.server 8765 --bind 127.0.0.1

# 2. 起一个干净的 Edge 调试实例（另开终端）
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new \
  --disable-extensions --remote-debugging-port=9333 \
  --user-data-dir="%TEMP%\cfdns-edge-clean" about:blank

# 3. 跑测试
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/popup-preview.html popup tools/preview/popup
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript
CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/options-preview.html options tools/preview/options

# 手机视口（390×844）
VIEWPORT=390x844 CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/userscript-preview.html userscript tools/preview/userscript-mobile
VIEWPORT=390x844 CDP_PORT=9333 node tools/preview/smoke-test.mjs \
  http://127.0.0.1:8765/tools/preview/popup-preview.html popup tools/preview/popup-mobile
```

重新生成图标：`node tools/make-icons.mjs`

验证真实扩展加载（可选）：用 `--load-extension` 指向 `extension/`、`--disable-extensions-except` 指向同一目录启动 Edge，再运行 `CDP_PORT=9333 node tools/preview/extension-check.mjs`。

## 常见错误

| 提示 | 原因 |
| --- | --- |
| `Invalid access token（9109）` | 令牌复制不完整、已删除或已过期 |
| `Authentication error（10000）` | 令牌没有对应权限，检查 DNS Edit / Zone Read |
| 读取域名列表失败 / 403 | 缺 `Zone → Zone → Read`，改用手动 Zone ID |
| `Record quota exceeded` | 该套餐的 DNS 记录数到上限 |
| `Content for A record must be a valid IPv4 address` | 内容填错类型 |

改完记录一般几秒内生效；本地 DNS 缓存可能更久，可以用 `dig +short 名称 @1.1.1.1` 验证。

## License

MIT，见 [LICENSE](LICENSE)。
