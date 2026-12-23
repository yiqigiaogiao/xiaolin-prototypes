# 小林智伴协作流程

先阅读 [项目开发规范](AGENTS.md) 和 [本地运行说明](README.md)。人工开发和使用 Codex 等 Agent 时遵循相同流程。

## 发布授权

| GitHub 账号 | 交付方式 |
|---|---|
| `yiqigiaogiao`（负责人）、`fuxiaopanda`、`kwalin038-ui`（已授权协作者） | 可直接推送原仓库 `main` 并发布，无需 PR 或逐次审批。需要讨论时也可主动开 PR。 |
| 其他受邀成员 | 推送任务分支，提交 PR 由负责人审核。 |
| 外部贡献者 | 从个人 Fork 提交 PR，由负责人审核。 |

负责人维护直接发布名单。成员使用本人账号，核对 GitHub 实际写入权限和分支规则。此名单约定团队流程，GitHub 权限另行配置。遇到推送限制时走 PR，不绕过保护。

## 开发前同步

明确任务范围、目标端、入口和验收结果。多人同时改共享文件时先约定分工。首次参与可运行以下命令。

```sh
git clone https://github.com/yiqigiaogiao/xiaolin-prototypes.git
cd xiaolin-prototypes
```

下文假设 `origin` 指向原仓库 `yiqigiaogiao/xiaolin-prototypes`。先运行 `git status -sb` 和 `git remote -v`，保护未提交的工作。如果 origin 指向个人 Fork，可用 `git remote add upstream https://github.com/yiqigiaogiao/xiaolin-prototypes.git` 添加原仓库。已配置 upstream 时先核对地址。下文访问原仓库的命令相应改用 upstream，个人分支仍推到 Fork。

**直接发布**时，在干净的工作区执行以下命令。若本地 main 已有未推送提交，先核对归属，避免带上无关改动。

```sh
git switch main
git pull --ff-only origin main
```

**提交 PR** 时，运行 `git fetch origin`，再用 `git switch -c fix/tablet-binding-return origin/main` 创建独立任务分支。按实际任务替换分支名，建议使用 feat、fix、docs 或 refactor 前缀。

## 调用 ZHL 原型模板

新增原型默认运行 `node templates/zhl.cjs init 新目录 "产品名"`，用 `node templates/zhl.cjs --version` 查看当前模板。

发布新版时，在 `templates/ZHL原型模板_V主版本.次版本` 下保留独立的 `build.cjs` 和使用说明，可追加修订号。验证新建和改造流程，更新示例链接、测试及下载包后，把版本号（如 `1.1`）加入 `templates/releases.json`，随新版一起提交。草稿不入清单，旧版目录保留。

[使用手册与调用语句](templates/ZHL原型模板_V1.0/README.md) · [在线示例](https://yiqigiaogiao.github.io/xiaolin-prototypes/zhl-v1/) · [下载独立包](https://yiqigiaogiao.github.io/xiaolin-prototypes/zhl-v1/ZHL原型模板_V1.0.zip)

新项目用 `init`，保留原项目并行接入用 `adapt`，已有走查外框的项目对照规范就地调整。提交时给出「原入口 → 场景与步骤 → 新入口 → 验收结果」映射。核对产品版本、功能置顶、三级导航、流程图、页面说明、编号、阿程、窄屏和原地址。不得提交客户数据与音色训练材料。

## 构建和提交

1. 每次更新都按 [开发规范](AGENTS.md) 主动同步阿程的讲解、选讲目录和配音，按 [维护说明](README.md#阿程讲解维护) 验收。网页变更执行 `node build.cjs --pages`，验证受影响的页面、返回路径、权限和流程，核对版本记录、功能角标与页面说明。纯文档任务检查链接和差异即可。
2. 用 `git status --short` 查看改动，按实际路径逐项暂存源码及对应的 `docs/` 产物。运行 `git diff --cached --check`、`git diff --cached --stat`，确认只包含任务相关文件且没有敏感数据。
3. 以任务为单位提交，例如 `git commit -m "fix(tablet): 从设备绑定码返回设置并保留登录状态"`。

修改模板本身时，额外执行以下命令。前两条使用 Node.js 18+，第三条使用 Python 3 标准库，生成独立下载包。提交 `templates/` 中相关源码及 `docs/zhl-v1/` 的预览和压缩包。只改小林业务时不需要重新打包模板。

```sh
node templates/test-zhl.cjs
node build.cjs --pages
python3 templates/package-zhl.py
```

## 直接发布到 main

推送前执行以下检查。第一条日志应为空，第二条日志只应包含本次准备发布的提交。

```sh
git fetch origin
git log --oneline HEAD..origin/main
git log --oneline origin/main..HEAD
```

如果远端有新提交，先在干净的工作区整合。仅对本人尚未发布的提交使用 `git rebase origin/main`。解决源码冲突后重新构建网页、复测、提交必要的产物更新，再做上述检查。业务冲突无法判断时联系对应修改人。

确认当前分支是 main 后运行 `git push origin main`。若推送因远端更新被拒绝，重复同步与验证，禁止强推。用 `git rev-parse HEAD` 和 `git ls-remote origin refs/heads/main` 核对提交。

## 提交 PR

使用 `git push -u origin HEAD` 推送任务分支到有权限的仓库。打开 [新建 Pull Request](https://github.com/yiqigiaogiao/xiaolin-prototypes/compare)，以原仓库 main 为目标。按模板填写影响范围、验收步骤和测试结果，界面变化附脱敏截图，注明版本和角色。收到意见后在原分支追加提交。由负责人审核后合并。

## 上线验收与回退

- 原仓库 main 的 docs 目录是 GitHub Pages 发布源。网页推送或合并后，在 [Actions](https://github.com/yiqigiaogiao/xiaolin-prototypes/actions) 核对对应提交的部署结果，打开受影响的[线上入口](https://yiqigiaogiao.github.io/xiaolin-prototypes/) 实测。反馈提交号、页面链接、验证结果和未测项。局域网服务需独立更新。
- 若出现回归，记录版本、复现步骤及对应提交。直接发布的普通提交用 `git revert 提交号` 创建反向提交，合并的 PR 可使用 GitHub Revert 创建回退 PR。保留后续成员的工作，核对源码和生成文件，复测并按授权方式发布。禁止重写共享历史。
