# FOLIO 隐私与数据流 · Privacy and data flow

V12.0.0 · [English](#english) · [本机 AI 设置 / AI setup](AI.md)

本文说明原版 FOLIO 如何处理资料。自行部署的版本可能修改代码或另加日志和统计工具。使用他人部署的网站前，请核对运营者的说明。

## 先选择适合你的体验方式

| 方式 | 照片和尺寸 | 网络活动 |
| --- | --- | --- |
| 公开体验版 | 识别、即时预览、手动叠图在浏览器中完成。写实示例使用预制图片。 | 打开网站会请求页面、图片和识别组件。站点托管方可能记录 IP、访问时间和请求路径。原版静态站没有生成接口或密钥输入框。 |
| 离线单页 | 和公开体验版一样，可直接使用内置模特。 | 打包的单页包含所需体验资源，可离线打开。 |
| 本机服务 | 选择照片、填尺寸、创建即时预览与切换内置场景均无需向模型服务商发送试穿资料。 | 浏览器从本机读取配置状态。点击测试连接或确认生成才会使用对应的服务接口。 |

只想浏览穿搭时，可以直接使用内置模特。若使用自己的照片，建议选背景简单、没有旁人、证件、门牌或屏幕内容的全身照。只使用有权处理和提交的资料。

## 哪些操作会发送数据

通过 `node server.cjs` 启动本机版后，浏览器与本机服务通信。本机服务根据任务使用你选择的服务地址、模型及密钥。请在确认弹窗中逐次核对，尤其是切换了服务之后。

| 操作 | 数据去向与内容 |
| --- | --- |
| 保存服务、任务分配 | 浏览器将配置交给本机服务。保存本身不会请求出图。 |
| 测试连接 | 本机服务用密钥向指定接口查询模型信息。不会提交照片、尺寸或场景描述。 |
| 生成本人模特 | 确认后发送重新编码的全身照、试穿示意图、商品拼图、服装系列、名称和颜色、身高、肩宽、胸围、腰围、臀围与内腿长。照片中的脸和背景仍然可见。 |
| 更换穿搭 | 与生成本人模特相同，已有首套参考成片时还会附上该图。即使只换一件，仍发送整套资料。 |
| 生成背景 | 发送场景描述和构图指令。请勿在描述中写入个人资料。该请求不附带照片、衣服或身材数据。 |

服务商可能返回图片数据，也可能返回供本机服务取回图片的链接。服务商及其交付系统的记录、保存期限、训练用途和删除方式取决于对方的政策和账号设置。FOLIO 无法替你删除对方收到的资料。「停止等待」、超时或关掉页面都无法保证撤回已经发出的请求，仍可能计费。

## 哪些内容会留下

- **当前页面。** 照片、尺寸、识别结果、穿搭草稿、写实成片和最近生成的背景保留在页面内存中。页面切换可能保留这些内容。重新加载页面会重置体验数据。社区发布、关注、商家操作、下单、付款和发货均为本页模拟，其他访客看不到，也不会发生实际交易。公开版和本机版结算都使用示例收货信息。
- **本机服务。** 服务配置含服务地址、模型、密钥、任务分配及用量统计。可用 Windows 当前账户数据保护时，配置加密保存在项目内的 `.folio-private/ai-config.dat`。该文件不存试穿照片、尺寸或生成图片。非 Windows 或新配置无法启用加密时，只保存在服务进程内。以配置页底部提示为准。已有文件无法解密时会停止覆盖。请使用原账户打开或恢复备份。
- **设备上的副本。** 下载到设备的穿搭图、截屏、浏览器缓存与设备备份由你管理。发布预览中的「面部模糊」只作用于该流程输出的合成图。原照、私密草稿、写实请求和其他直接导出的图片仍可能包含清晰面部。保存前请逐张检查覆盖范围、倒影和背景。

## 如何清除

1. 在个人模特旁选择「清除我的模特及数据」移除当前模特和试穿缓存。草稿、已发布的本地作品和其他页面数据请通过重新加载页面重置。若有多个标签页，请分别处理。
2. 在本机「AI 服务配置 → 我的服务」逐项删除不再使用的服务。删除也会清除对应的任务分配与本机统计。共用同一密钥的三个预设和复制的服务要分别处理。关闭浏览器不会清除已保存的配置。
3. 如需完全重置本机配置，先关闭所有本机服务，确认不再需要原有设置后再移除 `.folio-private/ai-config.dat`。若另行设置过环境变量，也需在设置它的环境中处理。废弃或泄露的密钥请到签发平台撤销。
4. 请单独处理下载文件、截屏、备份和已分享的副本。联系服务商处理对方保留的数据。不要在公开问题、日志或录屏中附上真实照片、尺寸、密钥或配置文件。

实现可参阅 [个人模特](../personal.js)、[图片打包](../photolab.js)、[背景](../scene-lab.js)、[本机服务](../server.cjs) 和 [配置存储](../vault.cjs)。安全问题见[安全报告说明](../SECURITY.md)。

---

<a id="english"></a>

## English

This describes the unmodified FOLIO release. Operators of other deployments may change the code, logging or analytics. Check the operator's notice before using their site.

### Choose a mode

| Mode | Photos and measurements | Network activity |
| --- | --- | --- |
| Public demo | Recognition, instant previews and manual layering run in the browser. Realistic examples use pre-made images. | The browser loads the site, images and recognition assets. Hosting providers may log IP addresses, times and request paths. The original static build has no generation endpoint or key form. |
| Offline HTML | Same preview features, including built-in models. | The single file bundles the assets needed for offline use. |
| Local server | Selecting a photo, entering measurements, previewing a model or switching built-in scenes sends no fitting data to a model provider. | The page reads configuration status from the local server. Provider requests follow a connection test or a confirmed generation. |

You can browse with a built-in model. For personal fitting, use a full-body photo against a simple backdrop. Check for bystanders, IDs, door numbers and screens. Only use material you have permission to process and submit.

### What gets sent

When you run `node server.cjs`, your browser talks to the local server. It uses the service, model and key assigned to the task. Check the confirmation dialog each time, especially after switching providers.

| Action | Destination and data |
| --- | --- |
| Save a service or assignment | The browser sends settings to the local server. Saving alone requests no image. |
| Test a connection | The local server uses the credential to query model information from that endpoint. It sends no photos, measurements or scene prompts. |
| Generate personal model | After confirmation, the provider receives a re-encoded full-body photo, fitting guide, product collage, collection, item names and colors, height, shoulder width, chest, waist, hips and inseam. The face and background remain visible. |
| Change an outfit | Same inputs, plus the first reference result if available. Changing one item still sends the entire set. |
| Generate a background | The provider receives scene text and composition instructions without photos, garments or measurements. Leave personal information out of the prompt. |

A provider may return image data or a link that the local server retrieves. Provider and delivery-system logging, retention, training use and deletion policies depend on the service and account settings. FOLIO cannot erase data already received by others. Stopping the wait, timing out or closing the page cannot guarantee cancellation. Charges may still apply.

### What persists

- **Current page.** Photos, measurements, recognition results, drafts, generated looks and recent backgrounds live in page memory. In-app navigation can retain them. Reloading resets the demo state. Posts, follows, merchant actions, orders, payments and shipping are local simulations. Other visitors cannot see your activity and no purchase takes place. Both public and local checkout use example shipping details.
- **Local service.** Profiles include addresses, model names, keys, task assignments and usage counters. When Windows account protection is available, the encrypted file is `.folio-private/ai-config.dat` in the source directory. It contains no fitting photos, measurements or generated images. On other platforms, or when encryption cannot be initialized for a new configuration, profiles live in server memory only. Check the storage notice in settings. If an existing encrypted file cannot be read, writes are blocked. Use the original account or restore a backup.
- **Device copies.** You manage downloads, screenshots, browser caches and device backups. Face blur (面部模糊) in the publishing preview applies only to that workflow's composite output. Source photos, private drafts, generation requests and other exports can still show the face. Inspect the coverage, reflections and background in each image before sharing.

### How to clear data

1. Use 清除我的模特及数据 beside the personal model to remove the current model and fitting cache. Reload the page to reset drafts, local posts and other demo state. Repeat for each open tab.
2. In AI 服务配置 → 我的服务 delete each unwanted profile. This also clears its assignments and local usage counters. Remove all three presets and any copies if they share a retired key. Closing the browser leaves persisted settings intact.
3. For a complete local reset, stop all local server processes. Once you are sure you no longer need the settings, remove `.folio-private/ai-config.dat`. Handle any separately configured environment variables at their source. Revoke retired or exposed keys with the issuer.
4. Manage downloaded files, screenshots, backups and shared copies separately. Contact the provider about its retained data. Keep real photos, measurements, credentials and configuration files out of public issues, logs and recordings.

See the [personal model](../personal.js), [image packing](../photolab.js), [backgrounds](../scene-lab.js), [local server](../server.cjs) and [configuration storage](../vault.cjs) implementations. For security concerns see [SECURITY.md](../SECURITY.md#english).
