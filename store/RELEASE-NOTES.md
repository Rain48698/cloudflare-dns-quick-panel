![Cloudflare DNS 快捷面板](https://raw.githubusercontent.com/Rain48698/cloudflare-dns-quick-panel/main/docs/screenshot-popup.png)

## 安装 / 使用（先看这里）

### 桌面扩展（Edge / Chrome）

1. 下载本页的 `cloudflare-dns-quick-panel-1.2.2.zip`（安装包，不是 `-store` 那个）并解压
2. 打开 `edge://extensions/`（Chrome 用 `chrome://extensions/`），开启「开发人员模式」
3. 点「加载解压缩的扩展」，选择解压后里面的 `extension/` 文件夹
4. 打开扩展选项，粘贴 Cloudflare API 令牌，点「保存并验证」
5. 点工具栏图标，或按 `Alt+Shift+D`

### 油猴脚本（桌面 / 手机）

推荐一键安装，之后脚本更新会自动同步：

1. 安装脚本管理器：[Tampermonkey](https://www.tampermonkey.net/)、[ScriptCat 脚本猫](https://scriptcat.org/) 或 [Violentmonkey](https://violentmonkey.github.io/)
2. 点 **[ScriptCat 安装](https://scriptcat.org/zh-CN/script-show-page/9437)** 或 **[GreasyFork 安装](https://greasyfork.org/zh-CN/scripts/609214)**，在管理器页面里点「安装」
3. `dash.cloudflare.com` 默认显示；其他网站首次从油猴菜单「Cloudflare DNS：启用/关闭此网站悬浮窗」或按 `Alt+Shift+D` 启用，之后该网站所有页面默认显示
4. 第一次打开时填令牌，可选填 Zone ID

也可以手动安装：新建脚本，粘贴 `userscript/cloudflare-dns-quick.user.js` 全文。

### 令牌权限

- 必须：`Zone → DNS → Edit`（区域 → DNS → 编辑，不是「DNS 设置」）
- 可选：`Zone → Zone → Read`（区域 → 读取，用于列出/切换域名；没有就手动填 Zone ID）
- 创建令牌：<https://dash.cloudflare.com/profile/api-tokens>

## 更新内容

### 扩展 1.2.2

- 修正令牌权限文案：需要 Zone 级「DNS」编辑，不是账户级「DNS 设置」
- popup 与设置页增加「创建 API 令牌」直达链接
- 面板右上角直达 GitHub 仓库

### 油猴脚本 1.2.4

- 全站注入但默认隐藏，按站点启用：菜单命令或 `Alt+Shift+D` 开关，选择持久化
- `dash.cloudflare.com` 默认启用；其他网站启用后该域名所有页面默认显示
- 设置面板增加「创建 API 令牌」直达链接

### 文档

- 修正手机端说明：Android Edge 支持安装扩展（商店只收录部分扩展、不支持侧载），手机版 Chrome 不支持扩展
- README 首图裁掉下半部分空白，体积从 42 KB 降到 32 KB
- 中英文 README、AGENTS 与 release 说明同步更新

## Edge 商店状态

商店里的 1.2.1 仍在审阅；等 1.2.1 审核结束后再提交 1.2.2 更新，避免重置审核队列。Chrome Web Store 需要一次性 US$5 注册费，暂不上架。

## 脚本发布

- ScriptCat：<https://scriptcat.org/zh-CN/script-show-page/9437>
- GreasyFork：<https://greasyfork.org/zh-CN/scripts/609214>

## 文档

- 中文：<https://github.com/Rain48698/cloudflare-dns-quick-panel/blob/main/README.zh-CN.md>
- English：<https://github.com/Rain48698/cloudflare-dns-quick-panel/blob/main/README.md>
