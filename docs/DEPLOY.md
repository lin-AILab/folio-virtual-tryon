# 部署 FOLIO 静态体验版

在线演示只提供浏览器内试穿、示例图和模拟交易。要启用第三方 AI，请在自己的电脑上按 [AI 指南](AI.md)运行本机版。请勿将本机服务器或配置目录暴露到公网。

## 本地检查

在源码根目录用 Node.js 22 或更新版本运行以下命令。项目无需安装 npm 依赖。

```sh
npm test
npm run build
npm run preview
```

打开 [本机预览](http://127.0.0.1:4319/)，检查首页展墙、试衣间、社区和商城。直接访问 `#ai` 应返回体验界面。按 Ctrl+C 停止预览。

## 公开托管

1. 只上传 `dist/` **里面的文件**，保留目录结构、隐藏文件 `.nojekyll` 及许可声明。站点入口为 `index.html`。不要直接发布仓库根目录。
2. GitHub Pages 可使用独立的 `gh-pages` 分支，在仓库的 Settings → Pages 选择 Deploy from a branch，选择该分支和根目录。更新时用新的构建产物替换静态文件。[配置指南](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. 也可以把相同产物上传到[腾讯云 CloudBase 静态托管](https://docs.cloudbase.net/hosting/manage)或 [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)。请在开通前核对所选平台的域名要求、文件大小、流量额度和费用。
4. 用手机及浏览器无痕窗口访问部署地址和 `#studio`，确认能看到预设男女模特，切换单品和场景，刷新子路径时图片正常。确保站点不会提示用户输入密钥，也没有开启实际支付。

## 离线分发

运行 `npm run offline` 生成 `release/FOLIO-v12-offline.html`。可通过 Releases 单独提供下载。保存文件后用新版桌面 Edge 或 Chrome 打开，完整体验无需安装服务器。若浏览器限制本地文件，请使用上面的预览命令。发布衍生版本前请阅读[图片说明](../ASSETS.md)和[第三方声明](../THIRD_PARTY_NOTICES.md)。

---

# Deploying the demo

Use Node.js 22 or later. Run `npm test`, `npm run build`, then `npm run preview`. Visit http://127.0.0.1:4319/ and stop the preview with Ctrl+C. No npm packages are required.

Publish only the **contents** of `dist/`, including `.nojekyll` and notices. For GitHub Pages select the root of a dedicated `gh-pages` branch under Settings → Pages. Check quotas and terms before using other hosts. Verify the home page and `#studio` in a private window and on a phone. The public demo has no API key form or live checkout. Keep the optional AI service and its configuration on your own computer.

Run `npm run offline` to create `release/FOLIO-v12-offline.html` for standalone downloads. Open it in current desktop Edge or Chrome. Review the [asset terms](../ASSETS.md) and [third-party notices](../THIRD_PARTY_NOTICES.md) before redistributing.

