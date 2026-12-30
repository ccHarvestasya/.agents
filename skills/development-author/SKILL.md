---
name: development-author
description: アプリケーションの要件定義、基本設計、詳細設計、外部仕様、実装・試験、READMEを作成・更新する。依頼とプロジェクトに合う工程を選択し、必要な検証と引継ぎを行う。
---

# Development Author

[プロジェクト適用規則](../project-common/project-profile.md) と [作成共通規則](../author-common/author-playbook.md) を読む。対象、依頼範囲、適用契約、成果物、必要な確認を確定する。[開発プロファイル](../project-common/development-profile.md) の必要条件を確認し、新規開発や軽微な修正で不要な工程・文書・承認を一律に要求しない。

## 作成モード

依頼されたモードの資料だけを読む。複数の成果物が依頼された場合は該当するモードを順に適用する。

| モード | 参照 |
| --- | --- |
| 要件定義・受入条件 | [要件定義](references/requirements/workflow.md) |
| 基本設計・アーキテクチャ・外部仕様 | [基本設計](references/design/workflow.md) |
| 詳細設計・内部契約 | [詳細設計](references/detailed-design/workflow.md) |
| 実装・修正・試験 | [実装](references/implementation/workflow.md) |
| README | [README](references/readme/workflow.md) |

独立した外部仕様書は基本設計モードで外から観測できる契約、入出力、エラー、権限、互換性と確認条件を定める。内部方式を決定する必要がある場合は詳細設計の該当観点を適用する。

## 実行

[モデル選択規則](../project-common/model-routing.md) を適用する。製作担当と設定を選ぶ。既存の実行環境と権限を尊重する。

自己確認と適用される機械検証を行う。独立レビューが必要な場合は `development-review`、製作・独立レビュー・修正の連携を依頼された場合は `produce-and-review` に引き継ぐ。
