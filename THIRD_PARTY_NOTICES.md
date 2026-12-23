# 第三方声明 · Third-party notices

FOLIO 的个人模特与照片校正功能使用下列浏览器组件和模型。它们保留各自的许可证。分发包含这些组件的站点、源码或离线包时，请一并保留相应声明和许可文本。

Third-party runtimes and models remain under their own licenses. Keep the applicable notices and license texts with copies that contain these components. See [ASSETS.md](ASSETS.md) for FOLIO demo images.

## 浏览器组件 · Browser components

| 组件与来源 | 用途与打包方式 | 许可文本 |
| --- | --- | --- |
| [face-api.js 0.22.2](https://github.com/justadudewhohacks/face-api.js/tree/0.22.2) | `assets/localfit.js` 包含浏览器构建文件和下列两组权重 | [MIT](assets/face-license.txt) |
| [TensorFlow.js Core 1.7.0](https://github.com/tensorflow/tfjs/tree/tfjs-v1.7.0/tfjs-core) | face-api.js 内嵌的推理运行时 | [Apache-2.0](assets/posture-license.txt) |
| [tslib](https://github.com/microsoft/tslib/tree/1.11.1) | face-api.js 的 TypeScript 运行时辅助函数。上游声明的依赖范围为 `^1.11.1` | [Apache-2.0](assets/posture-license.txt) · [Microsoft 版权声明](assets/runtime-license.txt) |
| [seedrandom 2.4.3](https://registry.npmjs.org/seedrandom/-/seedrandom-2.4.3.tgz) | TensorFlow.js Core 内嵌的随机数工具，包括 Alea | [MIT 及 Alea 声明](assets/runtime-license.txt) |
| [MediaPipe Tasks Vision 0.10.22-rc.20250304](https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.22-rc.20250304.tgz) | `assets/posture.js` 包含浏览器运行时和 WebAssembly，供姿态识别和人像分割使用 | [Apache-2.0 与随附声明](assets/posture-license.txt) |

上游依赖清单见 [face-api.js package.json](https://github.com/justadudewhohacks/face-api.js/blob/0.22.2/package.json) 与 [TensorFlow.js Core package.json](https://github.com/tensorflow/tfjs/blob/tfjs-v1.7.0/tfjs-core/package.json)。

## 识别模型 · Model data

| 模型 | 来源 | 位置与许可 |
| --- | --- | --- |
| Tiny Face Detector | [face-api.js 权重](https://github.com/justadudewhohacks/face-api.js/tree/0.22.2/weights) | `assets/localfit.js` · [MIT](assets/face-license.txt) |
| Face Landmark 68 Tiny | [face-api.js 权重](https://github.com/justadudewhohacks/face-api.js/tree/0.22.2/weights) | `assets/localfit.js` · [MIT](assets/face-license.txt) |
| Pose Landmarker Lite, float16, v1 | [Google 原文件](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) · [模型卡](https://huggingface.co/litert-community/MediaPipe-PoseLandmarker-Lite) | `assets/posture.js` · [Apache-2.0](assets/posture-license.txt) |
| Selfie Multiclass 256 × 256, float32, v1 | [Google 原文件](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite) · [模型卡](https://huggingface.co/litert-community/MediaPipe-ImageSegmenter-Selfie-Multiclass) | `assets/hair.js` · [Apache-2.0](assets/posture-license.txt) |

模型许可说明见 [face-api.js 维护者的答复](https://github.com/justadudewhohacks/face-api.js/issues/315) 和上表所列模型卡。Google 提供了 [Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) 与 [Image Segmenter](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter) 使用文档。

## 封装与校验 · Packaging and verification

FOLIO 将人脸检测和关键点权重清单及二进制数据封装进脚本。MediaPipe 的浏览器代码经过本地加载适配，移除了源映射地址，WebAssembly 和模型使用 gzip 与 Base64 封装。下表的 SHA-256 对应解码、解压后的原始文件。

FOLIO embeds the face model manifests and weights in JavaScript. The MediaPipe wrapper adapts loading for local use, omits the source map URL and embeds the WebAssembly and model files using gzip and Base64. The checksums apply to the decoded, uncompressed files.

| 文件 | SHA-256 |
| --- | --- |
| `tiny_face_detector_model-shard1` | `b7503ce7df31039b1c43316a9b865cab6a70dd748cc602d3fa28b551503c3871` |
| `face_landmark_68_tiny_model-shard1` | `b98e9f2f7da76f8a6dda9741a36ed485b224b889d552de2b2c1bb16217f67bfc` |
| `vision_wasm_internal.wasm` | `f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7` |
| `pose_landmarker_lite.task` | `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a` |
| `selfie_multiclass_256x256.tflite` | `c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0` |

## 可选的在线服务 · Optional hosted services

自行配置 AI 服务时，图片处理、收费和结果使用范围以所选服务的约定为准。服务商的云端模型、账户和调用额度不随 FOLIO 源码提供。

Optional hosted AI services have their own terms for image processing, charges and outputs. The source distribution does not include provider accounts, hosted model weights or service credits.
