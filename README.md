# 小林机器人交互原型

[体验首页](https://yiqigiaogiao.github.io/xiaolin-prototypes/) · [手机 App](https://yiqigiaogiao.github.io/xiaolin-prototypes/app/) · [机器人平板](https://yiqigiaogiao.github.io/xiaolin-prototypes/tablet/) · [管理后台](https://yiqigiaogiao.github.io/xiaolin-prototypes/admin/)

[开发规范与 Agent 指引](AGENTS.md) · [成员协作流程](CONTRIBUTING.md) · [PR 模板](.github/pull_request_template.md)

## 本地运行

安装 Node.js 18 或更新版本，在仓库根目录运行 `node build.cjs`，随后用浏览器打开对应入口。构建无需安装第三方依赖。

| 项目 | 生成入口 | 源码 |
|---|---|---|
| 手机 App | dist/app/index.html | app |
| 机器人平板 | dist/tablet/index.html | tablet |
| 机器人后台 | dist/admin/index.html | admin |

可选用 Python 在本机预览，在三个终端分别运行以下命令。

```sh
python -m http.server 8787 --bind 127.0.0.1 --directory dist/admin
python -m http.server 8788 --bind 127.0.0.1 --directory dist/app
python -m http.server 8789 --bind 127.0.0.1 --directory dist/tablet
```

## V1.6 电子相框

在同一浏览器中打开上述安卓端与平板端，保持相同主机名。可从底部「操作流程」搜索「电子相框」直达演示，也可登录后从以下入口进入。

1. 安卓端首页选中被看护人，打开「电子相框」。分享页只显示当前接收人。选取照片，可附加配文、问题和示例语音，再发送。
2. 平板端以对应用户登录。首页第二屏打开「照片 → 电子相框」，或从第三屏进入。选择「待机相框」，点播原声，或通过「语音指令」模拟读图、回复。确认发送后，安卓端可从「消息 → 相框互动」继续聊天。
3. 平板端可以收藏照片、把带回复的对话存入「时光相册」，也可以播放预置的周、月、季、年故事。安卓端撤回分享会同步移除该组照片、关联对话及其相册入口。

本功能为浏览器原型。图片、录音、语音识别与周期故事使用示例素材，文字朗读依赖浏览器语音支持。相框记录按设备、被看护人及发送者区分，仅在本机浏览器保存。请使用模拟资料。不同浏览器或不同设备之间不会联网投递。

## V1.5 通话、健康与硬件

- 安卓端从首页电话图标选择语音或视频。平板端从智能陪护进入通话聊天，搜索联系人或选择多人通话。呼叫后自动模拟接通，右上角可邀请成员。画面使用示例人物，未接入真实通话。
- 安卓端健康监测的 S1 设计示例使用 12 月 13 日数据，切换本周其他日期查看无数据状态。新增设备及手动同步后按当前用户的模拟记录展示。
- 安卓端扫码添加硬件后进入待连接状态。平板从记录查询进入更多记录、健康监测、设备管理，连接后可同步数据。

## 原型维护入口

开发与验收遵循 [原型页面与跨端走查](AGENTS.md#原型页面与跨端走查)。下表用于定位源码。

| 维护内容 | 修改位置 |
|---|---|
| 版本顺序、各端摘要、入口和本期功能 | `versions.json` 的 `app`、`tablet`、`entries`、`features` |
| 版本目录、说明面板与当前版本路由 | `shell.html` |
| 页面名称、静态说明和动态功能说明 | `page-guide.js` 及具体业务页调用的 `parent.describe` |
| 操作步骤、跨端衔接、功能排序及角标 | `flow.js` 与 `flow-dock.html` |
| 两端模板与版本装配 | `app/v*.html`、`tablet/v*.html`、`build.cjs` |

## 发布新版本

1. 将 app 与 tablet 中最近的页面模板各复制一份，例如 v1.2.html。未变更的一端沿用上一版内容。保留 ASSETS 占位符。
2. 每端的 pictures.json 按图片编号共用。新增画面时使用新编号，保留历史编号及其内容。
3. 将版本号、日期、标题和两端各自的更新说明加到 versions.json 首位。第一条是默认版本。每端的 entries 配置版本卡片的直达入口，第一项为默认落点。支持流程的版本填流程名称数组，历史静态画板填名称到编号的映射。features 按端列出本次新增或实质更新的流程名称，与 flow.js 保持一致。仅标记所选版本更新的功能，新增流程同步登记。
4. 运行 `node build.cjs`，测试左右栏、窄屏入口、历史版本和原型交互。版本链接使用 #v1.0 这样的片段。
5. 执行 node build.cjs --pages 后核对 docs 目录。按协作流程将源码与对应生成文件一并提交至原仓库 main 后，GitHub Pages 发布 docs 目录。本地演示服务单独更新。

## 协作

仓库公开可读。负责人及[直接发布名单](CONTRIBUTING.md)中的成员可直接推送 main 并触发线上部署，无需 PR。其他贡献者通过分支或个人 Fork 提交 PR，由负责人审核合并。请勿提交访问密钥、客户数据、服务日志、原始设计文档和个人环境配置。

