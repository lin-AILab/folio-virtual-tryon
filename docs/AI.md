# FOLIO 本机 AI 试穿指南 · Local AI guide

V12.0.0 · [English](#english) · [隐私与数据流 / Privacy](PRIVACY.md)

**想先看看效果？** 公开体验版和离线单页可直接试搭、切换内置场景和查看「写实示例」。示例是预先准备的图片，与你的照片无关。即时预览也无需密钥。下文仅适用于希望用自己的服务生成新图片的用户。

## 1. 启动本机版

准备 Node.js 22 或更新版本，在源码根目录运行以下命令。无需安装 npm 依赖。

```sh
node server.cjs
```

保持终端打开，访问 [AI 服务配置](http://127.0.0.1:4318/#ai) 和 [试衣间](http://127.0.0.1:4318/#studio)。如已设置环境变量 `PORT`，请使用终端打印的地址。按 Ctrl+C 停止服务。

直接打开 HTML、使用普通静态服务器或访问公开演示时，配置入口关闭。请使用本机服务打印的 `127.0.0.1` 地址，并将服务留在个人电脑的回环网络内。

## 2. 配置国内接口

项目不附带密钥。请使用自己有权使用的北京地域百炼密钥。配置页「获取密钥」指向[阿里云的密钥说明](https://help.aliyun.com/zh/model-studio/get-api-key)。在输入资料前，请自行核对账号的地域、权限、额度、计费和数据处理条款。

1. 进入「国内接口预设」中的「阿里云百炼」，填写「百炼 API 密钥」。已有配置可点「更新密钥」。
2. 默认保留「业务空间 ID」为空，使用共享地址 `https://dashscope.aliyuncs.com/api/v1`。使用专属空间时只填 ID，检查预览地址是否为 `https://<空间ID>.cn-beijing.maas.aliyuncs.com/api/v1`。请勿把密钥填进地址或空间 ID。
3. 可先点「测试连接」。本机服务会使用密钥查询模型列表，不提交试穿资料或生成图片。测试通过也可能缺少出图权限。测试本身不保存新密钥。
4. 点「保存并启用」。三个预设共用这把密钥，分别成为三项任务的主服务。此操作会替换三个国内预设、重设任务分配并清空备用项，其他自定义服务仍会保留。若只需调整一项，请用下方的「我的服务」。

下表记录 [registry.cjs](../registry.cjs) 中的默认值。实际可用的模型取决于你的服务和账号。

| 任务 | 预设模型 ID | 提交给模型的内容 |
| --- | --- | --- |
| 生成本人模特 | `qwen-image-3.0-pro` | 全身照、六项尺寸、穿搭示意图、商品拼图、服装系列及单品名称和颜色 |
| 更换穿搭 | `wan2.7-image-pro` | 同上，有首套成片时还会附上该参考图 |
| 背景生成 | `wan2.7-image` | 场景描述和构图要求，不含试穿照片或尺寸 |

### 分别指定服务

在「我的服务」选择「新增服务」、编辑已有服务或「复制配置」。填写服务名、接口格式、基础地址、模型名和相应密钥，点「保存服务」。更改地址或格式时需要重新输入密钥。随后在「任务分配」选择主服务和可选的备用服务，点「保存分配」。使用「切换」后也要保存分配。备用服务仅手动切换，失败后不会自动将资料转发给另一家。

支持百炼原生接口、OpenAI 兼容 JSON 或表单、Gemini 原生格式。试穿需要支持多张参考图的图片编辑，背景需要文生图。协议名称相同也可能存在参数、图片大小或张数限制。仅配置自己信任的服务。若填入预估单价，界面用它估算成本，实际费用以服务商账单为准。

## 3. 试穿和局部换装

1. 在「试衣间」点「创建个人模特」，选择一张清晰的单人正面全身照，头顶与双脚都要入镜，双臂自然下垂。支持 JPG、PNG、WebP，最多 10 MB。个人模特需要全身照。
2. 按厘米填写身高、肩宽、胸围、腰围、臀围和内腿长，最多一位小数。点「创建并试穿」即可在浏览器内预览。此时不会向模型服务商发送照片。
3. 选好第一套衣服，点「写实生成」，选择「生成本人模特」。检查照片、尺寸、服务名、接口地址和模型，愿意发送这些资料且接受可能的费用时再确认。首张成功的成片会成为后续换装的参考。
4. 例如只想换上衣时，保留裤子、鞋和包，选中新的上衣，再核对清单。部分预设支持「上装搭配」或「下装搭配」，整套造型或连衣裙可能同时替换多件。先看即时效果，满意后点「写实生成」，选择「更换穿搭」并确认。切换单品不会自动请求出图。
5. 切换「影棚」「湖畔」「夜街」无需生成。若需新场景，点「生成背景」，输入 1 至 500 个字符并核对目标服务后确认。例如「雨后街角，浅灰石板地面，柔和的阴天自然光」。最近四张背景可在当前页面复用。

**局部换装的范围。** 选单件控制的是目标搭配。写实服务收到的是全身参考和完整搭配，整张图都可能变化。当前实现没有像素级区域遮罩。面部、身形、姿势和机位依靠原照、实测尺寸、参考图和提示词约束，仍可能偏移。结果仅作风格参考，请按商品尺码表判断是否合身。

**重试前先检查。** 「停止等待」只能停止本页等待，已提交的任务仍可能执行和计费。重新提交可能再次扣费。当前页面最多缓存八套写实结果。再次成功执行「生成本人模特」会建立新基准并清空先前结果，修改照片或尺寸也会清除相应缓存。离开前请保存需要的图片。

## 4. 排查问题

| 现象 | 建议操作 |
| --- | --- |
| 只能看到「写实示例」 | 确认运行的是 `node server.cjs` 并用它打印的回环地址进入。 |
| 测试失败或查不到模型 | 先核对地域、空间 ID、模型名和密钥权限。有些接口不支持列表查询。 |
| 测试通过但生成失败 | 核对任务分配是否保存、模型是否支持本次操作和参考图数量，以及账号额度。避免连续重复提交。 |
| 重启后配置丢失 | 查看配置页底部的存储提示。仅保存在服务进程内的配置随进程退出而清除。详见[隐私说明](PRIVACY.md)。 |

---

<a id="english"></a>

## English

**Try it without an API key.** The public demo and offline HTML offer instant previews, built-in scenes and pre-made examples (写实示例). Those examples do not use your photo. Follow these steps only if you want to generate new images with your own provider.

### 1. Start the local app

Use Node.js 22 or newer. Run `node server.cjs` in the source directory. No npm dependencies are required. Keep the terminal open and visit [AI settings](http://127.0.0.1:4318/#ai) and the [fitting room](http://127.0.0.1:4318/#studio). If you set `PORT`, use the URLs printed in the terminal. Stop the server with Ctrl+C.

Use the printed `127.0.0.1` URL. Opening an HTML file or running a generic static host leaves AI settings disabled. Keep the local server on your personal computer's loopback interface.

### 2. Bring your own key

FOLIO includes no API credentials. Use an authorized Beijing-region Model Studio key. The 获取密钥 link opens [Alibaba Cloud's key instructions](https://help.aliyun.com/zh/model-studio/get-api-key). Check the account's region, access, quota, pricing and data terms before proceeding.

1. In 国内接口预设 → 阿里云百炼, enter the key in 百炼 API 密钥. For an existing setup choose 更新密钥.
2. Leave 业务空间 ID blank for `https://dashscope.aliyuncs.com/api/v1`. For a dedicated workspace enter only its ID. Verify that the preview matches `https://<workspace-id>.cn-beijing.maas.aliyuncs.com/api/v1`. Keep keys out of URLs and workspace IDs.
3. Optionally select 测试连接 to query model listings with the key. This sends no fitting data, requests no image and does not save the new key. A successful listing does not verify generation access.
4. Choose 保存并启用 to apply the key to all three presets. This replaces the presets, assigns all three primary services and clears backup assignments. Other custom services remain available. To edit just one service, use 我的服务 instead.

These defaults come from [registry.cjs](../registry.cjs). Model availability depends on your provider and account.

| Task | Default model ID | Model inputs |
| --- | --- | --- |
| Personal model (生成本人模特) | `qwen-image-3.0-pro` | Full-body photo, six measurements, fitting guide, product collage, collection, item names and colors |
| Outfit change (更换穿搭) | `wan2.7-image-pro` | Same inputs plus the first successful result if available |
| Background (背景生成) | `wan2.7-image` | Scene description and composition instructions only |

**Separate providers.** Under 我的服务 choose 新增服务, edit a profile or use 复制配置. Enter the name, format, base URL, model and key. Select 保存服务. Changing the URL or format requires entering the key again. In 任务分配 select a primary and optional backup per task. Choose 保存分配, including after selecting 切换 to swap profiles. Switching is manual. A failed request will not automatically forward your data to a backup.

The adapters cover native DashScope, OpenAI-compatible JSON or multipart forms and native Gemini. Fitting requires multi-image editing. Backgrounds require text-to-image generation. Verify provider-specific options, input sizes and image counts. Use only trusted endpoints. Any unit price entered here is a local estimate. Check the provider's bill for actual charges.

### 3. Fit an outfit and change one item

1. In the fitting room choose 创建个人模特. Use a clear front-facing full-body photo of one person, head and feet visible, arms relaxed. Accepted formats are JPG, PNG and WebP up to 10 MB.
2. Enter height, shoulder width, chest, waist, hips and inseam in centimeters with up to one decimal place. Choose 创建并试穿 for a browser preview. This step sends no photo to an AI provider.
3. Pick the first outfit. Select 写实生成 → 生成本人模特. Review the photo, measurements, service, address and model. Confirm only if you agree to send the data and accept possible charges. The first successful image becomes a reference for subsequent changes.
4. To swap a top, keep the trousers, shoes and bag selected, choose the new top and check the list. Some presets pair upper and lower looks (上装搭配 / 下装搭配). Dresses or full looks may replace several pieces. Changing items previews locally. To request a new image select 写实生成 → 更换穿搭 and confirm.
5. The studio, lakeside and night street scenes work without generation. For a new scene, choose 生成背景 and enter 1–500 characters. Review the service before confirming. The last four generated backgrounds can be reused on the same page.

**Limits of a partial change.** Selecting one item specifies the desired outfit. The model receives full-body references and the complete outfit and can redraw the entire image. There is no pixel-level editing mask. Photo, measurements, guidance and prompts encourage consistency, but face, proportions, pose and framing may change. Use results for styling and check the product's size chart for fit.

**Before retrying.** 停止等待 stops waiting in the UI. A submitted job may still run and incur charges. Resubmission may incur another charge. The page caches up to eight outfit results. A successful new personal-model request replaces the baseline and clears prior results. Changing the photo or measurements also clears the relevant cache. Save images you want to keep before leaving.

### 4. Troubleshooting

| Symptom | Check |
| --- | --- |
| Only 写实示例 appears | Use `node server.cjs` and its printed loopback URL. |
| Connection or model lookup failed | Verify the region, workspace ID, model and permissions. Some providers do not implement model listing. |
| Listing works but generation fails | Check saved task assignments, image-editing support, reference count and quota before retrying. |
| Settings disappeared on restart | Read the storage notice in AI settings. Memory-only profiles expire when the server exits. See [Privacy](PRIVACY.md#english). |
