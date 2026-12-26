# GPT取り込み用JSON仕様（selfsupport-study-plan v1）

GPTの自己管理チャットで翌日の学習予定を確定したら、下記のJSONだけを出力させ、アプリの
「予定入力 → GPTから予定を取り込む」に貼り付ける。コードブロック（```json）付きでも可。

## 項目

| 項目 | 必須 | 型 | 内容 |
|---|---|---|---|
| schema | 必須 | 文字列 | 固定値 `"selfsupport-study-plan"` |
| version | 必須 | 数値 | 固定値 `1` |
| importId | 任意 | 文字列(64字以内) | 取込ごとの識別子。同じ値を再取込すると警告表示（置換なので重複はしない） |
| targetDate | 必須 | `YYYY-MM-DD` | 対象日。当日以前は不可。開いている予定入力の日付と一致が必要 |
| tasks | 必須 | 配列(1〜30件) | 学習タスク |
| tasks[].order | 必須 | 整数(1以上) | 実行順序。昇順に並べる |
| tasks[].name | 必須 | 文字列(60字以内) | タスク名 |
| tasks[].plannedMinutes | 必須 | 整数(1〜600) | 予定時間（分） |
| tasks[].problemCount | 任意 | 整数(1〜999) | 予定題数。タスク名に「（n題）」として付加（名前に既に「n題」があれば付加しない） |
| tasks[].plannedStartTime | 任意 | `HH:MM` | 予定開始時刻。表示のみ（通知・自動開始なし） |

## 出力サンプル

```json
{
  "schema": "selfsupport-study-plan",
  "version": 1,
  "importId": "2026-12-27-001",
  "targetDate": "2026-12-27",
  "tasks": [
    { "order": 1, "name": "英語 長文読解", "plannedMinutes": 30, "problemCount": 2, "plannedStartTime": "19:00" },
    { "order": 2, "name": "数学 新A 31～40番", "plannedMinutes": 40, "plannedStartTime": "19:40" },
    { "order": 3, "name": "理科 レンズ実験レポート", "plannedMinutes": 25 }
  ]
}
```

## GPTへの指示文（自己管理チャットに渡す用）

> 翌日の学習予定が確定したら、説明文を付けず、上記仕様のJSONのみを出力してください。
> targetDate は翌日の日付、order は実行順の1からの連番、plannedMinutes は分の整数にします。
> 題数がある場合は problemCount に入れ、開始時刻が決まっている場合のみ plannedStartTime（24時間表記 HH:MM）を入れてください。
> 学習以外（固定の予定・生活管理項目）は含めないでください。

## SelfSupportAppとの連携（GPT自己管理チャット用ルール）

夜に翌日の学習予定が確定したら、従来どおり通常の予定一覧を表示した後、SelfSupportApp取り込み用JSONを独立したコードブロックで出力する。

- schema は `selfsupport-study-plan`、version は `1`（固定）。
- importId は「対象日-001」（再作成時は 002、003 と更新）。
- targetDate は翌日の日付（YYYY-MM-DD）。
- tasks は学習タスクのみ（1～30件）。order は実行順の連番、name は60字以内、plannedMinutes は1～600の整数。
- problemCount（1～999）は設定がある場合のみ、plannedStartTime（HH:MM）は確定している場合のみ入れる。
- 固定予定・生活管理・学校準備・最終確認は含めない。大枠計画と個別タスクを重複登録しない。
- 未確定の時間や題数を勝手に設定しない。時間・題数の合計が確定した学習計画と一致することを確認する。
- JSONの中に説明文やコメントを入れない。
- 出力後、本人に「SelfSupportAppへの取り込みと予定の確定」を指示し、完了報告を求める。
- 日中の予定変更に伴う再出力は原則不要。
- 既存の自己管理・学習チャット・結果報告のサイクルは変更しない。

## 取り込み時の動作

- 対象日の「通常の学習タスク」（定期予定・宿題連携・「明日の準備・最終確認」以外）を、JSONの内容へ全置換する。
- 定期予定（固定）・宿題連携・生活管理（チェック類）・当日以前のデータは変更しない。
- 取り込み前に一覧を表示し、「この内容で置き換えて登録」で確定する。
