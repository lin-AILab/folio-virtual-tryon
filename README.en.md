# FOLIO · Virtual try-on

[Live demo](https://lin-ailab.github.io/folio-virtual-tryon/) · [Fitting room](https://lin-ailab.github.io/folio-virtual-tryon/#studio) · [30-second tour](https://github.com/lin-AILab/folio-virtual-tryon/releases/download/v12.0.0/FOLIO-30s.mp4) · [Downloads](https://github.com/lin-AILab/folio-virtual-tryon/releases/latest) · [中文](README.md)

Pick a look from the curved gallery, change a piece, then compare the outfit in a studio, by the lake and on a city street at night. The Chinese-language demo works on phones and desktops. You can try it without an account, a photo or an API key.

[![FOLIO gallery, outfit feed, fitting room and shopping demo](docs/media/cover.webp)](https://lin-ailab.github.io/folio-virtual-tryon/)

## Explore

<a href="https://lin-ailab.github.io/folio-virtual-tryon/"><img src="docs/media/try-on.png" width="148" alt="Scan to open FOLIO on a phone" align="right"></a>

- [Try a complete outfit](https://lin-ailab.github.io/folio-virtual-tryon/#studio/model/set301) or choose one from [Discover](https://lin-ailab.github.io/folio-virtual-tryon/#discover). Drag the bottom panel on mobile. Use 三景对比 to compare scenes.
- For a personal preview, select 创建个人模特, choose an authorized full-length photo and enter six measurements in centimeters. Preview proportions and garment shapes are approximate.
- To obscure your face, open the publishing preview, enable blur and check the result before saving. A direct studio download skips this step.
- Select individual pieces and sizes for a simulated order. Personal items are excluded from the total.

## Three ways to run

The hosted demo and the [offline HTML](https://github.com/lin-AILab/folio-virtual-tryon/releases/latest) process your photo in the browser. Photorealistic examples use bundled samples. Open the downloaded HTML in a recent version of Chrome or Edge. Posts, purchases and shipping are simulations. There is no shared feed or payment processing. Session edits are lost on reload, so download any images you want to keep.

The optional loopback service supports user-supplied AI credentials. External image requests can transmit personal data after confirmation and may be billed by the provider. See [privacy](docs/PRIVACY.md) and [AI setup](docs/AI.md).

```sh
git clone https://github.com/lin-AILab/folio-virtual-tryon.git
cd folio-virtual-tryon
node server.cjs
```

Requires Node.js 22 or newer. No npm install is needed. Open the [local studio](http://127.0.0.1:4318/#studio) or [AI settings](http://127.0.0.1:4318/#ai).

## Build

```sh
npm test
npm run build
npm run offline
npm run preview
```

Serve only the files inside `dist/` as the public demo. Preview on [port 4319](http://127.0.0.1:4319/). The standalone artifact is `release/FOLIO-v12-offline.html`. See [deployment](docs/DEPLOY.md).

The browser UI uses plain JavaScript, CSS and Canvas. The recognition models load on demand. The Node.js server is optional and for one local user. Future work includes shareable looks, printable outfit posters and contributed collections. See [contributing](CONTRIBUTING.md) and [security](SECURITY.md).

## Licensing

Original code is [MIT-licensed](LICENSE). Images may travel with the project. Standalone commercial reuse of those assets is excluded. See [image terms](ASSETS.md) and [third-party notices](THIRD_PARTY_NOTICES.md) for branding, bundled data, models and libraries.

