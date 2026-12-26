# GPT連携用 当日実績JSON仕様（selfsupport-daily-results v1）

完了履歴画面の「GPT連携用実績をコピー」で、対象日の実績をクリップボードにコピーする。
GPTの自己管理チャットに貼り付けて分析・翌日予定作成に使う。アプリのデータは変更しない。

## トップレベル

| 項目 | 内容 |
|---|---|
| schema / version | `"selfsupport-daily-results"` / `1` |
| generatedAt, timezone | 出力時刻（JST ISO8601）, `Asia/Tokyo` |
| targetDate, weekday{key,label}, isToday, dayClosed | 対象日・曜日。dayClosedは当日のみ（過去日はnull） |
| planTimes | 起床/出発/帰宅/勉強開始の予定（なければnull。`"none"`は外出・帰宅なし） |
| summary.byKind | kind別の件数・完了数・予定分・実績秒（重複なし。タスク単位の値を1回だけ合算） |
| tasks[] | タスク別の予定・実績 |
| lifeChecks | 服薬・出発前・帰宅後・部活後・夜の最終確認 |
| homework[] | 宿題・課題（当日に項目完了があったもの＋未完了のもの） |
| recurringPlans[] | その曜日に該当する定期予定と、タスク化・実施状況 |
| notes[] | GPT向けの解釈ルール（固定文） |

## tasks[]

- kind: `study`（通常の学習） / `recurring`（定期予定） / `homework`（宿題連携） / `final_check`（明日の準備・最終確認） / `unknown`（操作履歴のみ残りタスク定義が無い）
- status: `completed` / `in_progress` / `interrupted`（中断・一部実施） / `not_started` / `deferred` / `discarded`
- plan: `minutes`, `startTime`（GPT取込分のみ。なければnull）, `endTime`（常にnull＝未登録）
- actual.studySeconds: 学習時間（中断中を含まない）。未記録はnull
- actual.segments[]: 各実施区間 `start`, `end`, `durationSeconds`, `endReason`（`paused`/`completed`/`in_progress`/`end_not_recorded`）, `note`（`start_not_recorded`）
  - 同じタスクを複数回実施した場合は区間が複数並ぶ
  - 完了済みなのに segments が空 → 打刻（操作履歴）漏れ
- actual.interruptions[]: `pausedAt`, `resumedAt`（未再開はnull）, `gapSeconds`。休憩とは限らない（休憩はアプリに個別記録なし）
- closeAction / memo: 見直し時の記録（なければnull）
- 予定題数・実績題数はアプリに記録が無いため出力しない（題数はタスク名に含まれる場合あり）

## lifeChecks

各項目 `status`: `completed` / `incomplete`（対象日の状態があり未完了） / `not_recorded`（記録なし） / `not_applicable`（対象外）。
`completedAt`（ISO）, `completedTime`（HH:MM）を持つ。

- medicine.blue / medicine.red
- departureCheck（未完了時 progress、所要 durationSeconds）
- returnCheck（当日のみ answers を含む）
- clubAfterCheck
- tomorrowPrep（翌日分の確認状況: 服薬・カレンダー・部活・学校準備の done/notNeeded/pending 件数、durationSeconds）

## 保証・制約

- 存在しない時刻・実績を推測で補完しない（null）。
- 出力処理はデータを書き換えない。
- 過去日は、アプリに残っている履歴イベントと保存済みスナップショットの範囲で出力する。帰宅後チェックの回答内容など当日状態のみ保持される項目は過去日では出ない。
