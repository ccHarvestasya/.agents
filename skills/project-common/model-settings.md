# 標準モデル設定

[モデル選択規則](model-routing.md) の既定設定。Claude Code が進行・製作・修正を、Codex が独立レビュー・指摘追跡を担当する。実際の利用可否は実行前に確認する。

| 処理 | Claude Code | Codex |
| --- | --- | --- |
| 調査・情報整理 | haiku | gpt-6-luna / high |
| README・コミット文 | haiku | gpt-6-luna / high |
| 進行管理・要件・通常設計 | sonnet | gpt-6.2-sol / medium |
| 実装・修正 | sonnet | gpt-6.2-sol / medium |
| 通常レビュー・指摘追跡 | sonnet | gpt-6-luna / high |
| 複雑な設計・重大欠陥解析 | opus | gpt-6.2-sol / high |

複雑な設計・重大欠陥解析の設定を最終独立レビューにも使用する。

| 利用不能 | 代替候補 |
| --- | --- |
| Claude Code | Codexで進行・製作・修正、別のCodexセッションで独立レビュー |
| Codex | Claude Codeで進行・製作・修正、別のClaude Codeセッションで独立レビュー |
| 両方 | 中断し、不足を報告 |

## 実行例

- Claude Code の Agent ツールでは model 引数にエイリアスを指定する。CLI例は `claude -p --model <alias> "<作業指示>"`。
- Codex は利用可能なサブエージェント設定を指定するか、`codex exec --model <id> -c 'model_reasoning_effort="<effort>"' "<作業指示>"` を使用する。
- 独立レビューは [隔離実行手順](../produce-and-review/references/independent-review.md) を参照する。
