# 安全报告 · Security reporting

V12.0.0 · [English](#english)

## 私下报告漏洞

若项目已启用 GitHub 私密漏洞报告，请通过[项目的私密报告入口](https://github.com/lin-AILab/folio-virtual-tryon/security/advisories/new) 提交。若入口不可用，可在项目中仅请求维护者开启私密报告。请勿在公开 Issue、讨论或合并请求中披露漏洞细节。

请提供受影响的版本、运行模式、影响范围和使用虚构资料的最小复现步骤。请勿附上真实密钥、配置文件、个人照片、身材数据或未脱敏日志。若密钥已经泄露，请先在签发平台撤销，再更新所有使用它的服务配置。

## 部署边界

公开演示仅发布 `npm run build` 生成的 `dist/`。将 `node server.cjs` 限于受信任的个人电脑和回环地址。请勿通过端口转发、反向代理或隧道对外开放配置与生成接口。请勿分发 `.folio-private/`、环境变量文件或个人工作目录。详见[隐私说明](docs/PRIVACY.md)和[本机服务指南](docs/AI.md)。

---

<a id="english"></a>

## English

If GitHub private vulnerability reporting is enabled, use the [repository's private report form](https://github.com/lin-AILab/folio-virtual-tryon/security/advisories/new). If unavailable, ask the maintainers only to enable private reporting. Keep details out of public issues, discussions and pull requests.

Include the affected version, mode, impact and minimal reproduction using fictional data. Omit live keys, configuration files, personal photos, measurements and unredacted logs. Revoke exposed keys with their issuer first, then update every profile that used them.

For public hosting, publish only `dist/` from `npm run build`. Keep `node server.cjs` on a trusted personal computer's loopback interface. Do not expose configuration or generation endpoints through port forwarding, proxies or tunnels. Exclude `.folio-private/`, environment files and personal working directories from distributions. See [Privacy](docs/PRIVACY.md#english) and [Local AI](docs/AI.md#english).
