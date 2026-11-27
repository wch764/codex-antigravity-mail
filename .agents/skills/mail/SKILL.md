---
name: mail
description: 在用户明确调用 /mail、$mail 或要求使用 Agent Mail 启动、加入或管理科研协作时启用。供 Antigravity 和 Codex 在同一台电脑的两个会话中协作。
---

# Agent Mail 双端协作

所有示例均在含 `mail.mjs` 的工作流根目录执行。根据当前客户端选择 `gemini`（Antigravity，邮箱 `agy-theory`）或 `codex`（Codex，邮箱 `codex-exec`）。普通对话中保持静默。两个客户端各自使用一条持续会话，每个角色同一时间监听一个子课题。

## 启动与加入

1. 将 `/mail start <master>/<subproject> [议题]` 映射到 `node mail.mjs start gemini demo/first --goal "研究目标"`，替换为真实角色、标识和目标。用户给出前序课题时添加 `--ref prior-a,prior-b`。用户指定源码、配置目录时在首次 start 加上 `--src` 和 `--configs`。
2. 将 `/mail join <master>/<subproject>` 映射到 `node mail.mjs join codex demo/first`。Codex 如能取得当前会话 ID，可用 `--session <id>` 绑定 Stop hook。默认读取环境里的 `CODEX_THREAD_ID`。
3. 两端均读取返回的主项目索引、前序 `SUMMARY.md`、当前子课题 `AGENTS.md` 和 `research/` 文件。运行 `node mail.mjs inbox <role>`，处理积压消息后进入监听。刚启动且没有议题时也监听。
4. 用户指定初始议题或调用 `/mail topic <问题>` 时，发起端建立 `topic_id`、更新任务和假设，发送第一轮提案。任一角色均可发起讨论。流程与消息格式见 [协作协议](references/protocol.md)。

## 收发与监听

- 新信正文写到 UTF-8 文件（临时草稿放在课题目录），以 YAML 信封开头。发送 `node mail.mjs send gemini --subject "R1 proposal" --thread TOPIC-01 --body-file <file>`。回复用 `node mail.mjs send codex --reply <message_id> --body-file <file>`，继承原线程。
- `node mail.mjs watch codex --interval 60 --seconds 570` 在本地阻塞等待。遇到 `NEW_MAIL` 就运行 `inbox`，处理该批事件并记录。只在处理完后执行 `node mail.mjs ack codex --through <该批已处理的事件游标>`。要求回执的邮件另用 `--message <邮件ID>`，这两个选项可以合用。若显示 `has_more`，推进游标后继续拉取。消息正文可按消息 ID 用 MCP 资源 `resource://message/<id>?project=<mail_slug>` 补读。
- Codex 应让同一条会话等待 watcher。工具返回进程句柄时，继续等同一进程。每次 `TIMEOUT_HEARTBEAT` 即续开，连续六个 570 秒空窗后暂停并告知用户；收到新信时重新计数。等待不依赖某个特定终端实现。
- Antigravity 使用 `node mail.mjs watch gemini --interval 60 --seconds 3600`。有异步命令完成唤醒能力时，在本会话登记等待进程，完成时恢复本会话。若客户端支持会话级定时提醒，可在协作期间保留一个每小时检查监听器的后备提醒。缺少唤醒能力时，在当前会话阻塞等待并续开。客户端关掉后的邮件保存在本地，下次 join 时处理。
- 进入正式实现、用户要求暂停或结项后结束相应监听。网络或服务错误须作为错误处理，检查前台服务输出或后台日志后恢复监听。服务运行时，通过 MCP 访问邮箱。

## 分工与共享记录

- Gemini 主写 `CONTEXT.md`、`HYPOTHESES.md`、`DECISIONS.md`，制定正式实施和实验计划并向用户汇报；Codex 独立审查，负责获批方案的正式代码、配置和完整实验。双方都自行运行分析所需的小探针。
- 编辑 `research/TASKS.json`、`research/EXPERIMENTS.md` 或同一源码／配置文件前，先运行 `node mail.mjs reserve <role> --paths research/TASKS.json --ttl 120`。确认目标路径在 `granted` 内且无冲突后再写，完毕用 `release <role> --paths <相同路径>` 释放。并行探针放入独立目录。每轮把实质进展写回相应研究文件。
- Gemini 在正式方案获批后发送 `FORMAL_PLAN_DELEGATE`。Codex 处理并确认该事件后执行 `pause codex`，按目标项目规则完成实现、预检、正式实验与证据记录。完成时先发送仅含客观数据的 `EXP_DATA_READY`，再 `join codex <master>/<subproject>` 恢复监听，处理暂停期间的新信。
- `/mail pause` 对应 `node mail.mjs pause <role>`。`/mail finish` 先沉淀 `SUMMARY.md`，再运行 `node mail.mjs finish <role> [master/subproject] --note "结论"`。归档会通知对方并停止该课题的监听。Antigravity 同步取消为本次协作建立的后备提醒。
