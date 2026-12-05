# 商店文案（中文）

## 名称

```
Cloudflare DNS 快捷面板
```

## 简短说明（≤132 字符）

```
一个 API 令牌快速查看、新增、修改、删除 Cloudflare DNS 记录，支持 A/AAAA/CNAME/TXT/MX、代理与 TTL。
```

## 详细说明

```
不想为了改一条 DNS 记录在 Cloudflare 后台点五六层？这个扩展把记录列表放进浏览器工具栏：点开图标，搜索、新增、修改、删除都在一个面板里完成。

■ 主要功能
• 一个 Cloudflare API 令牌完成配置，不需要账号密码
• 域名（Zone）下拉切换，记住上次选择
• 按名称/内容搜索，按 A、AAAA、CNAME、TXT、MX 过滤
• 快速新增，表单保持打开，适合连续添加
• 行内修改名称、内容、TTL、代理开关、MX 优先级
• 删除二次确认，避免误删
• 代理/TTL 规则自动处理
• 深色模式跟随系统

■ 使用方法
1. 在 Cloudflare → My Profile → API Tokens 创建 Custom Token
2. 权限勾选 Zone → DNS → Edit；想自动列出域名再加 Zone → Zone → Read
3. 打开扩展选项，粘贴令牌，点“保存并验证”
4. 选择默认域名，点工具栏图标即可使用

■ 令牌权限
必须：Zone → DNS → Edit（区域 → DNS → 编辑，不是「DNS 设置」）
可选：Zone → Zone → Read（区域 → 读取）
只有 DNS 权限时，也可以在设置页手动填写 Zone ID（32 位十六进制），同样能增删改记录。

■ 创建令牌
https://dash.cloudflare.com/profile/api-tokens

■ 隐私
• 令牌只保存在浏览器本地存储（chrome.storage.local）
• 所有请求直连 https://api.cloudflare.com，没有后端、没有中转
• 没有统计、没有广告、没有远程代码
• 卸载扩展或清除令牌即可删除本地数据

■ 开源
https://github.com/Rain48698/cloudflare-dns-quick-panel
MIT License

本项目是第三方工具，与 Cloudflare, Inc. 无隶属关系。
```

## 分类

Developer Tools / 开发者工具

## 语言

Chinese (Simplified)；可追加 English

## 关键词

cloudflare, dns, dns manager, api token, developer tools, 域名, 解析
