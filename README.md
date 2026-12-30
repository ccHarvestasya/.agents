# 汎用アプリケーション開発スキル

Claude CodeとCodexを利用して、アプリケーションの要件定義、設計、実装、レビュー、検証を行うためのスキル集です。
開発言語やフレームワークを限定せず、対象プロジェクトの規約と開発方式に合わせて利用できます。

## スキル一覧

| スキル | 機能 |
| --- | --- |
| [project-coordinator](skills/project-coordinator/SKILL.md) | 工程の選択、作業計画、進行管理 |
| [development-author](skills/development-author/SKILL.md) | 要件定義、基本設計、詳細設計、実装・試験、README作成 |
| [development-review](skills/development-review/SKILL.md) | 要件、設計、実装・試験の品質レビュー |
| [produce-and-review](skills/produce-and-review/SKILL.md) | 製作、独立レビュー、修正、再検証の連携 |
| [git-commit](skills/git-commit/SKILL.md) | 差分確認、コミットメッセージの作成、コミット |

作成・レビューの共通規則やモデル選択規則は、`skills/` 配下の共通資料にまとめています。スキル間の参照を維持するため、ディレクトリ構成を保ったまま導入してください。

## 開発プロファイル

新規プロジェクトでは、利用対象と障害時の影響を独立に宣言し、必要な工程を選びます。

| 利用者範囲 | 方針 |
| --- | --- |
| Type 1（自分専用） | 最小限の機能と単純さを優先 |
| Type 2（限定した利用者への提供） | 提供先に合わせた利用環境・配布と直接の受入を優先 |
| Type 3（不特定の利用者への提供） | 選択理由、外部契約、保守、安全性、配布品質を明確化 |

影響度（low / medium / high）に応じて検証・独立レビューを追加します。例えば、個人専用でも秘密鍵や重要な永続データを扱う変更は厳格に扱います。既存の必須工程や安全条件は省略しません。宣言がない既存プロジェクトは従来の規約を維持します。

詳細は [開発プロファイル](skills/project-common/development-profile.md) と [AGENTS.mdテンプレート](templates/AGENTS.md) を参照してください。

## Git Subtreeによる導入

Git Subtreeを利用すると、開発対象のリポジトリ内でスキル集を管理できます。導入したファイルは対象リポジトリの履歴に含まれるため、チームメンバーも通常の `git clone` で取得できます。

### 前提

- GitとGit Subtreeが利用できること。
- Claude CodeとCodex CLIが利用できること（両AIを連携させる場合）。
- 導入・更新を行うリポジトリの作業ツリーがクリーンであること。

```sh
git status --short
git subtree -h
claude --version
codex --version
```

### 初回導入

利用先リポジトリのルートで次のコマンドを実行します。
`.agents/` がすでに存在する場合は、既存の内容を確認し、必要な移行を済ませてから導入してください。

```sh
git subtree add --prefix=.agents https://github.com/ccHarvestasya/.agents.git main --squash
```

導入後の構成は次のとおりです。

```text
your-project/
├── .agents/
│   ├── skills/
│   │   ├── development-author/
│   │   ├── development-review/
│   │   ├── git-commit/
│   │   ├── produce-and-review/
│   │   ├── project-coordinator/
│   │   └── 各種共通資料/
│   ├── templates/
│   │   └── AGENTS.md
│   ├── AGENTS.md   # スキル集自体の開発用（利用先には適用しない）
│   ├── LICENSE
│   └── README.md
└── AGENTS.md
```

`--squash` でスキル集の履歴をまとめて取り込みます。導入先の履歴はGit Subtreeによって更新されます。

### 更新

同じリポジトリのルートで次を実行すると、上流の `main` ブランチに公開された変更を取り込めます。

```sh
git subtree pull --prefix=.agents https://github.com/ccHarvestasya/.agents.git main --squash
```

更新時に導入先で変更したファイルとの競合が発生した場合は、通常のGitマージと同様に内容を確認して解消します。

参照先を変更する場合は、導入・更新の両方で同じ `--prefix` と履歴取り込み方式を使用してください。

## エージェントの設定

### 1. プロジェクト固有の規約

[AGENTS.mdテンプレート](templates/AGENTS.md) を利用先リポジトリのルートにコピーし、正式資料、成果物の出力先、検証コマンド、開発工程、Git運用を記入します。

ルートに既存の `AGENTS.md` がある場合は、必要な項目を既存の内容に統合してください。Claude Code用の既存の `CLAUDE.md` がある場合も、その規約を確認します。

### 2. Codex

Codexは利用先リポジトリの `.agents/skills/` に配置されたスキルを検出します。Git Subtreeでの導入後、リポジトリのルートから起動してください。

```sh
codex
```

スキルの配置仕様は [Codexの公式ドキュメント](https://learn.chatgpt.com/docs/build-skills) を参照してください。

### 3. Claude Code

Claude Codeが `.claude/skills/` から同じスキル集を読み込めるように、`.agents/skills/` へのリンクを作成します。

次のコマンドは利用先リポジトリのルートで実行します。`.claude/skills/` が存在しない場合に使用してください。

#### Windows（PowerShell）

ディレクトリジャンクションを利用します。

```powershell
New-Item -ItemType Directory -Path .claude -Force | Out-Null
New-Item -ItemType Junction -Path .claude/skills -Target (Resolve-Path .agents/skills).Path
```

#### Linux・macOS

シンボリックリンクを利用します。

```sh
mkdir -p .claude
ln -s ../.agents/skills .claude/skills
```

すでに `.claude/skills/` がある場合は、そのディレクトリを保持し、`.agents/skills/` 配下の各ディレクトリを個別にリンクします。以下は `development-author` の例です。

```powershell
# Windows
New-Item -ItemType Junction -Path .claude/skills/development-author -Target (Resolve-Path .agents/skills/development-author).Path
```

```sh
# Linux・macOS
ln -s ../../.agents/skills/development-author .claude/skills/development-author
```

他の4つのスキルと、`author-common`、`review-common`、`project-common`、`human-common` にも同様のリンクを作成してください。同名ディレクトリがある場合は、既存スキルとの競合を確認してから設定します。

Windowsのジャンクションは各端末で作成します。Gitのステージ対象にリンク先のファイルが重複して含まれないよう、対象プロジェクトの除外設定を利用してください。Linux・macOSで相対シンボリックリンクを共有する場合は、他の端末のリンク対応状況を確認してください。

リンクを設定したらリポジトリのルートからClaude Codeを起動します。

```sh
claude
```

スキルの配置とリンクの仕様は [Claude Codeの公式ドキュメント](https://code.claude.com/docs/en/skills) を参照してください。

## 使用方法

Claude Codeでは `/スキル名`、Codexでは `$スキル名` で対象スキルを指定します。

| 作業 | 呼び出し例 |
| --- | --- |
| 開発計画の相談 | `/project-coordinator 現在の要件から実装計画を整理して` |
| 要件定義・実装 | `/development-author ログイン機能を実装して` |
| 実装レビュー | `$development-review ログイン機能の差分をレビューして` |
| 製作と独立レビュー | `/produce-and-review ログイン機能を実装し、レビューして` |
| コミットメッセージ | `/git-commit 変更内容からコミットメッセージを作成して` |

製作・独立レビューの連携には `produce-and-review` を明示的に指定します。

## AIの役割分担とモデル選択

| 役割 | 通常の実行環境 |
| --- | --- |
| 進行管理、要件定義、設計、実装、修正、自己確認 | Claude Code |
| 独立レビュー、指摘追跡、再レビュー | Codex |

調査や文書整理、通常実装、複雑な設計、レビューなどの難易度に応じてモデルを選択し、処理コストと品質の両立を図ります。選択基準は [モデル選択・実行環境](skills/project-common/model-routing.md)、既定のモデル名は [標準モデル設定](skills/project-common/model-settings.md) を参照してください。利用先の AGENTS.md で使用可能なAI、設定ファイル、費用・代替承認方針を指定できます。

片方のAIが利用上限やサービス障害、権限制約などによって利用できない場合は、代替構成をユーザーに提示します。事前承認済みの範囲または個別承認に従って代替AIで継続します。単一AI構成でも独立レビューは別セッションで実施します。

## スキル集自体の開発

このリポジトリを改修するときは、ルートの [AGENTS.md](AGENTS.md) に従います。`skills/` と `templates/` は評価・改修の対象であり、改修の手順としては適用しません。

この `AGENTS.md` は、Git Subtreeで取り込んだ利用先の開発には適用しません。利用先の規約は、[AGENTS.mdテンプレート](templates/AGENTS.md) から利用先のルートに作成してください。ルートの規約を `AGENTS.md` だけで運用する利用先では、Claude Codeが `.agents/` 内のファイルを直接開いたときに、この `AGENTS.md` も読み込むことがあります。Claude Codeでの読み込み自体を避けるには、利用先の `.claude/settings.json` で `claudeMdExcludes` に `**/.agents/AGENTS.md` を指定します。Codexは、利用先の `.agents/` 内で起動すると両方の規約を読み込むため、利用先のルートで起動してください。

## スキルの検証

スキル集のルートで Node.js と Git を使って以下を実行します。GitHub Actions でも同じ検証を実行します。

```sh
node scripts/validate.mjs
node scripts/test-partial-stage.mjs
node scripts/test-git-isolation.mjs
node scripts/test-review-coverage.mjs
```

フロントマター、スキル名、相対リンクの参照先、判定コード、レビューのみの許可範囲・終了条件を静的に確認します。部分ステージの保全は一時Gitリポジトリで実際にコミットして確認します。Git環境変数を継承した場合にも外部インデックスが変化しないことを回帰テストで確認します。レビューの読み取り区間、照合対象の漏れ・重複を確認する補助ツールも回帰検証します。AIによるレビューのみの依頼への実際の応答や独立セッション連携は、別途実機で確認する必要があります。

## ライセンス

[Apache License 2.0](LICENSE)
