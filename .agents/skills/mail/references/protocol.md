# 双端科研协作协议

## 消息信封

讨论、计划、结果与结项消息以 YAML 开头，下面接 Markdown 正文。每个议题使用固定的 Agent Mail thread ID 与 topic_id。新议题从第一轮起计，在 Windows 上尽量让邮件主题短于 35 个 ASCII 字符，给归档路径留出空间。

```yaml
---
project: first
topic_id: TOPIC-01
round: 1
max_rounds: 3
sender_role: GEMINI_THEORY
intent: PROPOSAL
risk_tier: TIER_0_AUTO
convergence: OPEN
task_ref: TASK-001
---
```

| 字段 | 取值 |
|---|---|
| sender_role | GEMINI_THEORY、CODEX_EXEC |
| intent | PROPOSAL、REVIEW_RESPONSE、FORMAL_PLAN_DELEGATE、EXP_DATA_READY、ANALYSIS_PROPOSAL、ESCALATE_USER、PROJECT_COMPLETED |
| convergence | OPEN、AGREED、DISPUTED、BLOCKED_ON_USER |
| round | 1、2、3。同轮提案与审查使用相同轮次 |
| risk_tier | TIER_0_AUTO、TIER_1_REPORT、TIER_2_APPROVAL |

## 讨论、探针与正式执行

1. 发起者陈述问题、假设、证据路径和可证伪预测。审查者从数学、实现、数据、实验设计和验收条件独立检查。两端各自执行需要的短探针，检查计算资源是否可用，写入独立的 `results/<probe-id>/` 目录。
2. Tier 0 涵盖离线验证、单元检查和小规模可行性探针；Tier 1 涵盖已完成探针的综合与阶段汇报。Tier 2 涵盖正式完整实验、重大研究转向、基准或历史数据变更和三轮未决分歧。目标项目的资源和操作权限约束始终适用。
3. 每个议题最多三轮。同轮审查以 AGREED 或 DISPUTED 收尾。第三轮仍有分歧时，审查方用 ESCALATE_USER 列出分歧、各方证据和备选方案。Gemini 向用户汇报，任务标记为 BLOCKED_ON_USER。
4. Gemini 将最终方案细化到方程或算法、具体文件与配置、参数、计算预算、验收指标和停止条件。用户批准后写入 `DECISIONS.md`，任务设为 APPROVED_DELEGATED_TO_CODEX、owner 设为 codex，向 Codex 发送 FORMAL_PLAN_DELEGATE。Codex 确认接收、暂停监听并执行正式方案。已有相同范围的批准应记录和复用。
5. 正式实验或主要探针完成后，执行方先以 EXP_DATA_READY 共享客观指标、异常、日志、配置、随机种子与代码版本，独立起草自己的解释。对方独立检查证据。双方完成各自草稿后，再交换 ANALYSIS_PROPOSAL。相符解释和仍有分歧的机制分别记入研究文件，必要时设计可区分两种解释的小探针。
6. Gemini 把结论、证据限制和下一轮候选方案向用户汇报。结项摘要列出可复用结论、失败路径、配置、证据和遗留问题，供后续课题用 `--ref` 引用。

## 课题档案

每个主项目有一个 `SUBPROJECTS_INDEX.md`。其下 `subprojects/<slug>/` 包含身份与约束 `AGENTS.md`、元数据 `SUBPROJECT.json`、`src/`、`configs/`、`results/` 和 `SUMMARY.md`。在 `research/` 中保留以下文件。

| 文件 | 内容与维护方 |
|---|---|
| CONTEXT.md | Gemini 维护目标、假设前提、约束与评估指标 |
| HYPOTHESES.md | Gemini 维护预测及 UNTESTED、SUPPORTED、FALSIFIED 状态 |
| DECISIONS.md | Gemini 记录批准的计划、取舍、线程和证据 |
| EXPERIMENTS.md | 实验执行方追加客观记录，双方补充已交换的解释 |
| TASKS.json | 双方维护任务 ID、owner、轮次、risk_tier、验收条件与状态 |
