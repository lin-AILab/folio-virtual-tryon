# FOLIO · 开源虚拟试衣间

[在线体验](https://lin-ailab.github.io/folio-virtual-tryon/) · [直接试穿](https://lin-ailab.github.io/folio-virtual-tryon/#studio) · [30 秒演示](https://github.com/lin-AILab/folio-virtual-tryon/releases/download/v12.0.0/FOLIO-30s.mp4) · [离线下载](https://github.com/lin-AILab/folio-virtual-tryon/releases/latest) · [English](README.en.md)

在弧形展廊看中一套衣服，点「试这套」，换掉鞋子，看看同一身搭配在湖畔和夜街的样子。FOLIO 把穿搭灵感、个人试穿和模拟选购放在一个网页里。电脑和手机都能用，体验版无需登录或填写密钥。

[![FOLIO 首页展廊、穿搭社区、虚拟试衣间和商城](docs/media/cover.webp)](https://lin-ailab.github.io/folio-virtual-tryon/)

## 第一次体验

<a href="https://lin-ailab.github.io/folio-virtual-tryon/"><img src="docs/media/try-on.png" width="148" alt="扫码在手机上打开 FOLIO" align="right"></a>

1. 进入[穿搭社区](https://lin-ailab.github.io/folio-virtual-tryon/#discover)，打开一张穿搭卡片，点「试这套」。
2. 在试衣间切换男女模特、单品或整套搭配。点「三景对比」看影棚、湖畔和夜街。手机上可拖动面板把手。
3. 想留下穿搭图，可直接下载。需要遮脸时先进「发布预览」，开启面部模糊并核对遮挡范围，再保存。
4. 选购只需勾选喜欢的商品并选码。自有衣物不计价，订单按店铺分组模拟发货。

也可以[直接试穿白衬衫造型](https://lin-ailab.github.io/folio-virtual-tryon/#studio/model/set301)。想试自己的照片，点「创建个人模特」，选择有权使用的正面全身照，填写身高、肩宽、胸围、腰围、臀围和内腿长。浏览器生成搭配预览，比例与衣物轮廓可能存在误差，实际尺码请看商品信息。

| 试衣间 | 场景示例 |
|---|---|
| ![试衣间](docs/media/demo-studio.webp) | ![影棚、湖畔和夜街](docs/media/demo-example.webp) |
| **穿搭社区** | **单品商城** |
| ![发现页](docs/media/demo-community.webp) | ![商城](docs/media/demo-shop.webp) |

## 选择版本

| 版本 | 运行方式 | 照片处理与 AI |
|---|---|---|
| 在线体验 | 打开上方链接 | 照片和六项尺寸在当前浏览器处理。写实效果用预设样片展示 |
| 单文件离线体验 | 从 [Releases](https://github.com/lin-AILab/folio-virtual-tryon/releases) 下载 HTML 并用新版 Edge 或 Chrome 打开 | 包含图片和本地识别模型，不需要网络或服务密钥 |
| 源码本机版 | Node.js 22 或更高版本 | 本地预览可直接使用。若要外部生成，须自行配置密钥并确认发送 |

三种版本都使用示例商品和临时数据。互动、发布、订单、支付与发货仅作演示，其他访客看不到你的操作。刷新或关闭页面会清空当前会话，请先保存喜欢的穿搭图。外部模型服务可能收费。[隐私说明](docs/PRIVACY.md)

## 本机启动

使用 Node.js 22 或更高版本，无需安装 npm 依赖。

- **Windows 双击启动**可选「启动写实试衣间.cmd」或「打开AI服务配置.cmd」。启动器会分配空闲端口，请使用自动打开的网页或窗口里显示的地址，并保持窗口开启。
- **命令行启动**可按下面的步骤操作，默认端口为 4318。

```sh
git clone https://github.com/lin-AILab/folio-virtual-tryon.git
cd folio-virtual-tryon
node server.cjs
```

打开 [http://127.0.0.1:4318/#studio](http://127.0.0.1:4318/#studio)。如需配置模型，前往 [本机 AI 服务配置](http://127.0.0.1:4318/#ai)。服务只监听本机回环地址。国内接口预设、模型切换与密钥存储见 [AI 使用说明](docs/AI.md)。

## 构建与部署

```sh
npm test
npm run build
npm run offline
npm run preview
```

`npm run build` 输出静态站到 `dist/`。可通过 [本机 4319 端口](http://127.0.0.1:4319/) 预览。托管时只发布 `dist/` 里的文件。`npm run offline` 另生成 `release/FOLIO-v12-offline.html`。[部署说明](docs/DEPLOY.md)

## 实现与贡献

- `gallery.js` 以透视变换排列五层卡片。构建时提取独立 WebP，展墙使用轻量预览图。
- `virtual.js`、`studio.js` 与 `personal.js` 处理模特试穿、手动叠搭和个人预览。`recognition.js` 在需要时加载识别组件。
- `community.js`、`shop.js` 处理本次会话的图文、选品、尺码和模拟订单。
- `server.cjs`、`registry.cjs`、`vault.cjs` 与 `providers.cjs` 提供可选的单用户本机 AI 服务。

下一步计划探索可分享的搭配链接、穿搭海报及社区素材包。欢迎阅读[贡献指南](CONTRIBUTING.md)和[安全说明](SECURITY.md)。

## 许可

原创代码适用 [MIT](LICENSE)。示例图片可随项目展示和分发，不单独开放商用。图片、品牌、模型与第三方组件分别见[图片说明](ASSETS.md)和[第三方声明](THIRD_PARTY_NOTICES.md)。

