# 参与 FOLIO · Contributing

V12.0.0 · [English](#english)

欢迎提交问题、文档修正和代码改进。普通问题请在[项目 Issues](https://github.com/lin-AILab/folio-virtual-tryon/issues) 说明运行方式、系统、浏览器、复现步骤、预期与实际结果。涉及漏洞时请按 [SECURITY.md](SECURITY.md) 私下报告。

## 本地工作流程

1. 从自己的分支开始。使用 Node.js 22 或更新版本，在仓库根目录执行 `node server.cjs`，按终端提示进入试衣间。基础功能与测试均无需真实 API 密钥。
2. 修改源码并为行为变化补充测试。使用模拟响应和虚构数据。运行 `npm test` 和 `npm run build`。改动离线打包时再运行 `npm run offline`。
3. 涉及界面时，请检查桌面和手机宽度，核对公开演示与本机模式。提交合并请求时说明用户能看到的变化、验证结果和仍未覆盖的情况。可附使用内置素材的截图。

提交前检查差异。请勿提交 `.folio-private/`、密钥、个人照片、尺寸、订单资料、原始请求记录或构建产物。新增素材需说明来源、许可和可分发范围。请阅读[代码许可](LICENSE)、[图片使用说明](ASSETS.md)和[第三方声明](THIRD_PARTY_NOTICES.md)。

---

<a id="english"></a>

## English

We welcome bug reports, documentation fixes and code changes. For [ordinary issues](https://github.com/lin-AILab/folio-virtual-tryon/issues), include the mode, OS, browser, steps, expected behavior and observed result. Report suspected vulnerabilities privately via [SECURITY.md](SECURITY.md#english).

1. Work on a branch. Use Node.js 22 or newer and run `node server.cjs` from the repository root. Follow the printed fitting-room URL. Basic features and tests need no live API key.
2. Edit the source and add tests for changed behavior. Use mocked responses and fictional data. Run `npm test` and `npm run build`. For offline packaging changes also run `npm run offline`.
3. For UI changes, check desktop and mobile widths in both public demo and local modes. Describe the user-visible change, test results and remaining gaps in your pull request. Screenshots using bundled examples are welcome.

Review your diff. Exclude `.folio-private/`, credentials, personal photos, measurements, order details, raw request logs and build output. Document the source, license and redistribution terms for new assets. See the [code license](LICENSE), [image permissions](ASSETS.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
