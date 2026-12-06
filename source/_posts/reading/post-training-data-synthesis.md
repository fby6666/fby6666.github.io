---
title: MiniMax M4 技术报告阅读：后训练数据合成
date: 2026-12-04 18:23:05
categories: reading
tags: [读书笔记, 强化学习]
description: MiniMax M4 阅读笔记，记录 MSynth 任务合成、Mill 验证流程与任务难度控制。
---

**Scaling RL 扩展**到后期本质上来源于持续不断、可验证、且防作弊（Hack-resistant）的任务供给。MiniMax M4 把编程、办公协作、电脑操作 CUA、网络安全这些 domain 的task 全部抽象成**Harbor 格式三元组：`(Query, World, Verifier)`**——解法无关的自然语言需求、隔离可复现的容器/虚拟机环境、以及对模型严格隐藏的可执行验证器。

## MSynth：强化学习任务合成

<figure>
  <img src="/img/post-training-data-synthesis/msynth.png" width="2022" height="894" loading="lazy" alt="MSynth 从通用和定向管线生成候选任务，并交由 Mill 提炼">
  <figcaption>MSynth 任务合成流程</figcaption>
</figure>

### 通用任务合成（Standard Pipeline）

目的：持续挖掘多样化的现实世界场景，并提供可执行沙箱以生成大规模、标准化的Harbor格式候选任务。（也就是说在这条管线是用来进行大而广的分布去进行能力底座的task 合成）

这一部分也可以理解为模型能力的基石， 但是有一些高难度的长尾分布的场景在这样的通用管线是很稀疏的，为了解决这种长尾场景的问题后续又进行了三种针对弱点的定向的任务合成。

### 三条定向合成管线（Targeted Pipelines）

**弱项定向合成（Weak-Category Synthesis）**：

按任务分类和语言生态画像找出模型短板（如多文件重构、性能优化），定向回原始 PR 数据湖捞题。

**线上失败模式挖掘（Online Failure-Pattern Mining）**：

外部脱敏日志没有容器快照，因此把高频失败抽象成**“文本模式种子”**（将重复的故障抽象为文本模式种子，总结触发上下文和预期行为），去公开仓库湖里找能触发该模式的仓库重构任务。

合成完任务后先让当前策略跑几遍，如果模型根本复现不出那个错误，**直接丢弃该任务**（稳定重现那个真实错误）。

其实在terminal universe中提到了就是根据轨迹其实也有部分可以去进行这个最小的基础环境的合成，这里可能希望环境更加真实。

**工作区快照重放（Workspace Snapshot Replay）**：针对授权的内部反馈，直接恢复初始工作区容器快照并脱敏，完整保留日志里根本还原不出来的复杂依赖树和构建配置。

## Mill：自动化验证与提炼

<figure>
  <img src="/img/post-training-data-synthesis/mill.png" width="2014" height="814" loading="lazy" alt="Mill 依次执行作者校验、机械门禁、盲测和控制器决策">
  <figcaption>Mill 任务验证与提炼流程</figcaption>
</figure>

一个Task 是否是一个合格的Task需要有一套严格记得校验流程，使用judge 通常是带着答案去看题目，模型很容易有一些幻觉或者认知偏差。

其实这里大部分也就是和TB的Harbor的合格task流程很接近只是更加丰富。

**盲写替代解法（Author 阶段 A）**：固定需求和基础镜像不动。Author Agent 严禁看原参考补丁和原测试，只看需求文档自己拆解显性/隐性需求，写一份独立的替代解法（Alternative）。

**修测试 + 造陷阱（Author 阶段 B）**：此时打开原测试和原补丁，修复测试脚本、恢复基线回归测试，并专门构造**单需求陷阱（Single-requirement Traps）**——故意漏掉某一个需求的错误提交。

**无 Agent 机械门禁（Mechanical Gate）**：纯规则硬校验四件事：oracle连续跑两次全过（防 flaky）、什么都不做（No-op）必挂、**所有 Trap 必须挂掉（把 FP / 弱测试压下去）**、**所有 Alternative 必须通过（把 FN / 过拟合测试压下去）**。任何一项不符立刻打回 Author 重修。

**盲测审计（Solver × N + Reviewer）**：让看不到 Verifier 的 Solver 跑多轮真实 Rollout；再由一个**同样被隔离的 Reviewer**（看不到 Trap、Alternative 和 Author 报告，只看实际执行的现场）去重放并按**漏洞清单审计（检查是否存在未来 Git 历史泄露、构建残留、篡改测试文件、需求不可解等问题）**，给每次尝试打上 Correct / FN / FP 标签，最后由规则控制器决定交付（Clean）、留作兜底（Usable）、重置沙箱重试（Disputed）或直接枪毙（Unsolvable）。

文中给的Case 全都是关于github pr 清洗相关。

## 阅读思考

所以对于一款模型要具备丰富的Agent 能力如果是从头去做它一定是首先去根据领域去大规模去合成Task保证这样一个能力的底座，然后去针对这些弱点去定向的合成task 换个角度也就是我们student model 的learning signal。

*延伸笔记：Step5*

用 Code Agent 自动造题时，它会天然偏向自己熟悉、能做对的领域，导致稀疏长尾场景永远造不出来。

我们需要剥夺 Agent 的“出题想象权”，只保留它的“工程封装权”

- **强绑定“外部真实熵源”**：造题起点绝不能是“请生成一个困难的 Linux 任务”，而必须是现实世界已经发生过摩擦的客观记录——例如开源基建仓库里评论极长/经历多次回滚的 Issue、系统工具大版本 Breaking Change 迁移记录、冷门运维邮件列表里的排障长贴，或脱敏的生产失败日志与快照。
- **盲区探测**：Rollout跑真实的轨迹是否符合题目需求是否饱和。

### 如何控制任务难度？

任务难度由模型Rollout 是否解决决定，如何去控制难度？

除了下面四个轴以外模型还具备一定的元能力，但是这个元能力的pattern可以通过调控这四个轴

- **分布陌生度**（主流语言/常规库 → 冷门工具链/私有协议/跨版本依赖）
- **系统耦合度**（单文件孤立修改 → 跨模块/跨服务/构建链与运行时隐式联动）
- **反馈可观测度**（直接报错栈 → 静默错误、非确定性症状、误导性日志）
- **验收严苛度**（只测 Happy Path → 隐藏边界、性能底线、全量回归约束）

模型具备一定元能力，但是在一些更加专业的场景下，这个能力可能就无法做对甚至误导。

寻找长尾困难场景和技能？或者如何低成本的做这件事并且真实而不是为了难而难

就像这个博客里面去进行Code Agent的轨迹行为模式分析去进行其实这里就包含了很多元能力 https://kokolerk.github.io/blog/rl-trajectory-audit/

感觉还是真正难的还是去找到这个模型的不熟悉的场景

<figure>
  <img src="/img/post-training-data-synthesis/task-difficulty.png" width="2060" height="1062" loading="lazy" alt="编码智能体解题的搜索、规划、执行和验证阶段及各阶段常见问题">
  <figcaption>Coding Agent 解题轨迹的四个阶段</figcaption>
</figure>

