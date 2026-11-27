# Codex × Antigravity 科研协作邮箱

用同一台电脑上的 Antigravity 和 Codex 讨论一个课题、交换实验结果并保留各自的会话。两个客户端通过本机的 MCP Agent Mail 通信。工作流提供共享技能、课题目录、文件租约、收件监听，以及带中英文切换和结项操作的网页面板。

## 在新 Mac 上开始

准备好 **Git、Node.js 22 或更新版本、Codex 和 Antigravity**。安装脚本使用系统的 `curl` 和 `tar`。在终端运行以下命令。

```bash
git clone https://github.com/wch764/codex-antigravity-mail.git
cd codex-antigravity-mail
node mail.mjs setup
node mail.mjs serve --open
```

`setup` 根据当前 Node 进程的架构，从上游下载固定版本的 `am` 并校验 SHA-256。在 Apple 芯片 Mac 上使用原生 ARM64 Node 即会选择 ARM64 包，使用 Rosetta 下的 x64 Node 则选择 Intel 包。安装位置在本仓库的 `.local/`。再次运行 setup 会核对已安装版本并刷新工作区配置。

保留运行 `serve` 的终端，按 Ctrl+C 可停止。如果希望后台运行，在另一种启动方式下执行 `node mail.mjs up`，用 `node mail.mjs down` 停止。面板位于 [本机科研邮箱](http://127.0.0.1:8765/mail/)。默认网关监听本机 8765，Rust 服务监听本机 8766。

1. 在 **Antigravity 和 Codex 中分别打开刚克隆的同一个文件夹**。如果客户端在安装前已打开该目录，重新加载工作区，使其读取技能和 MCP 配置。Codex 提示信任项目或审阅 hook 时，可查看本地生成的配置。
2. 在 **Antigravity** 输入 `/mail start demo/first 请提出一个可以用小实验验证的假设`。
3. 在 **Codex** 输入 `$mail join demo/first`。两边都支持直接说“使用 mail 技能启动／加入 demo/first”。
4. 在面板打开 `demo / first` 查看往来邮件。要结束本轮协作，在任一端输入 `/mail finish` 并附上希望保留的结论。

## Agent Mail 的平台版本

本工作流使用 **MCP Agent Mail (Rust) v0.3.41**。macOS 与 Windows 共用一个上游源码仓库和版本号，各自使用按平台编译的包。Windows x64 也可以在 PowerShell 中执行上面的四条命令。[上游仓库](https://github.com/Dicklesworthstone/mcp_agent_mail_rust) · [官方版本与校验文件](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/releases/tag/v0.3.41)

| 平台 | 官方二进制包 |
|---|---|
| Mac · Apple Silicon | [aarch64-apple-darwin.tar.xz](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/releases/download/v0.3.41/mcp-agent-mail-aarch64-apple-darwin.tar.xz) |
| Mac · Intel | [x86_64-apple-darwin.tar.xz](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/releases/download/v0.3.41/mcp-agent-mail-x86_64-apple-darwin.tar.xz) |
| Windows · x64 | [x86_64-pc-windows-msvc.zip](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/releases/download/v0.3.41/mcp-agent-mail-x86_64-pc-windows-msvc.zip) |

手动下载时，先解压对应包，在仓库目录运行 `MAIL_AM="/完整路径/am" node mail.mjs setup`。setup 会核对版本并记住这个路径。

下载的二进制随附上游 LICENSE。库内维护的代码负责工作流和客户端接入。[上游许可证](https://github.com/Dicklesworthstone/mcp_agent_mail_rust/blob/v0.3.41/LICENSE)

## 带入自己的项目

主项目和子课题命名为 `master/subproject`。首次启动时可以将子课题的 `src/` 和 `configs/` 链接到本机已有目录。下面是 Mac 示例，运行时换成自己的目录。如果省略参数，工作流会建立空目录。

```bash
node mail.mjs start gemini lab/pilot --goal "验证实验假设" \
  --src "$HOME/work/my-project/src" --configs "$HOME/work/my-project/configs"
node mail.mjs join codex lab/pilot
```

默认研究目录为当前用户主目录下的 `am-hub/`。课题文件在 `<主项目>/subprojects/<子课题>/`。其中 `research/` 记录上下文、假设、决策、实验和任务，`results/` 存放证据，`SUMMARY.md` 用于传给后续课题。主项目的 `SUBPROJECTS_INDEX.md` 汇总状态。用 `--ref pilot` 可以在同一主项目内引用该摘要。

如需更改目录或端口，在首次 setup 前设置 `MAIL_HUB`、`MAIL_PORT`、`MAIL_BACKEND_PORT`，然后运行 setup。设置保存在忽略提交的 `.local/settings.json` 中，两端重新打开工作区后都能使用。Windows 建议用较短的研究目录。外部源码目录的访问权限由目标客户端和项目设置决定。

## 监听与分工

Gemini 提出研究计划并综合双方审查，Codex 负责独立审查和获批后的正式执行。双方各自运行需要的短探针。每个议题最多讨论三轮。正式实验结束后先同步客观结果，各自起草分析，再交换解释。暂停期间收到的信在重新加入时继续处理。

| 操作 | 示例 |
|---|---|
| 查看积压邮件 | `node mail.mjs inbox codex` |
| 等待新邮件 | `node mail.mjs watch codex --interval 60 --seconds 570` |
| 发送提案 | `node mail.mjs send gemini --thread TOPIC-01 --subject "R1 proposal" --body-file proposal.md` |
| 回复并确认处理进度 | `node mail.mjs send codex --reply 12 --body-file review.md`，然后 `node mail.mjs ack codex --through 13`。参数分别取自实际邮件 ID 和已处理事件游标 |
| 暂停／恢复 | `node mail.mjs pause codex`，随后 `node mail.mjs join codex lab/pilot` |
| 结项 | `node mail.mjs finish gemini lab/pilot --note "结论与证据在 SUMMARY.md"` |

Antigravity 的后台命令唤醒、Codex 的 Stop hook 和客户端是否保持会话，由所在机器的客户端运行方式决定。可以在两端先做一次提案与回复，确认会话能自动恢复；也可以用上表命令检查投递。断开后再次 join 会沿用该角色在该课题已确认的游标。[完整技能](.agents/skills/mail/SKILL.md) · [消息格式与协作协议](.agents/skills/mail/references/protocol.md)

## 配置与排查

- Antigravity 从 `.agents/skills/mail/` 和 `.agents/mcp_config.json` 加载工作区技能与 MCP。Codex 使用相同技能目录，setup 按本机位置生成 `.codex/config.toml` 和 `.codex/hooks.json`。移动仓库后重新执行 setup。[Antigravity 工作区发现规则](https://antigravity.google/docs/customization-discovery/)
- 面板打不开时，在终端运行 `node mail.mjs serve` 看启动错误。后台运行日志位于 `am-hub/.runtime/service.log`。两个端口均须空闲。如已运行本工作流的后台服务，可先执行 `node mail.mjs down`。
- 邮件数据库与 Git 归档位于 `am-hub/.am/`。研究目录、历史邮件、运行日志和官方二进制均在新机器上生成或下载。
