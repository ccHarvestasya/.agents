---
name: development-review
description: アプリケーションの要件、基本設計、詳細設計、外部仕様、実装・試験を根拠に基づいてレビューし、必要な修正、未確認事項、合否を報告する。
---

# Development Review

[プロジェクト適用規則](../project-common/project-profile.md) と [レビュー共通規則](../review-common/review-playbook.md) を読む。[レビュー実行の完了管理](../review-common/execution-completion.md) に従って読み取り・照合・検証を管理し、復旧可能な未確認があれば続行する。レビューの対象版、範囲、種別、適用契約を確定する。[開発プロファイル](../project-common/development-profile.md) による必要条件は対象範囲で照合し、分類の変更や既存必須ゲートの省略を行わない。依頼されたレビュー範囲の資料だけを読み、下流の詳細や新規機能を無断で要求しない。

| モード | 参照 |
| --- | --- |
| 要件・受入条件 | [要件レビュー](references/requirements/workflow.md) |
| 基本設計・アーキテクチャ・外部仕様 | [基本設計レビュー](references/design/workflow.md) |
| 詳細設計・内部契約 | [詳細設計レビュー](references/detailed-design/workflow.md) |
| 実装・試験 | [実装レビュー](references/implementation/workflow.md) |

外部仕様の場合は、基本設計のゲートに加え対象の外部契約、入出力、エラー、権限、互換性と観測可能な確認条件を照合する。README単独のレビューでは、対象読者、公開される操作、現在の実装・設定との整合、リンクと例をゲートとして確認する。重要な誤案内や利用不能な手順を Critical、利用を阻害しない改善を Major / Minor とし、共通判定と出力形式を適用する（指摘ID接頭辞は RM）。

各モードの付属資料と [共通安全性チェック](../review-common/security-checklist.md) の該当項目を使う。[共通出力形式](../review-common/output-format.md) と正式判定を維持する。

[モデル選択規則](../project-common/model-routing.md) に従い、レビュー担当と設定を選ぶ。独立レビューの条件はレビュー共通規則を適用する。実際のレビュー種別、モデル、証拠、未確認範囲を報告する。
