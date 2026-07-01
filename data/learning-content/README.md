# 学习地图与考试题库内容包

生成时间：2026-07-01T05:50:07.411Z

## 文件

- `learning-map.json`：按《醉清风学习通关手册目录》生成的阶段、关卡、解锁、角色条件和通关规则。
- `question-bank-draft.json`：题库草案。每题包含题型、答案、解析、来源文档、来源章节和签核状态。
- `learning-map-formal.json`：业务签核通过后的正式学习地图。
- `question-bank-formal.json`：业务签核通过后的正式考试题库。
- `validation-report.json`：生成时的题量统计，正式校验请运行 `node scripts/validate-learning-content.cjs`。
- `formal-validation-report.json`：正式题库校验报告。

## 关键口径

- 地图结构为“阶段 > 关卡 > 考试”。
- 每个考试关卡题库不少于15题。
- 每个考试关卡包含填空题、单选题、多选题。
- 主观题只放重要章节，单关最多3道。
- 草稿题库保留为 `draft_pending_business_signoff`，用于审计和回溯。
- 正式题库已按用户确认签核结果转为 `business_approved` / `formal_exam_ready`。
- 来源只使用企业文化资料和学习通关手册相关资料。

## 当前统计

- 考试关卡数：19
- 题库草案题目数：455
- 正式题库题目数：455

## 校验命令

```powershell
node scripts\validate-learning-content.cjs --map data\learning-content\learning-map-formal.json --bank data\learning-content\question-bank-formal.json --expected-signoff business_approved --report data\learning-content\formal-validation-report.json
```
