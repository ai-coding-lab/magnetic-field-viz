# アーキテクチャドキュメント

## ディレクトリ構成

```
magnetic-field-viz/
├── PROMPT.md           # 要求仕様
├── README.md           # プロジェクト概要
├── CONVERSATION.md     # 対話ログ
├── Dockerfile          # コンテナイメージ定義
├── docker-compose.yml  # コンテナ実行設定
├── .gitignore          # 除外ファイル設定
├── doc/
│   └── ARCHITECTURE.md # 本ドキュメント
└── src/
    ├── index.html      # メインページ
    ├── style.css       # スタイルシート
    ├── app.js          # メインアプリケーション
    └── summary.html    # プロンプト要約ページ
```

## 使用ライブラリ一覧

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| なし（バニラJS） | - | 依存ライブラリなし |

## コンテナレベルのデータフロー

```mermaid
graph LR
    subgraph Host
        Browser[ブラウザ]
    end

    subgraph Docker
        Nginx[nginx:alpine<br/>:80]
    end

    Browser -->|HTTP<br/>localhost:8888| Nginx
    Nginx -->|静的ファイル配信| Browser
```

## モジュールレベルのデータフロー

```mermaid
graph TB
    subgraph index.html
        Canvas[Canvas要素]
        Toolbar[ツールバー]
    end

    subgraph app.js
        State[State<br/>magnets, particles, flags]
        MagnetClass[Magnet Class]
        FieldCalc[calculateField<br/>磁場計算]
        FieldLines[drawFieldLines<br/>磁力線描画]
        ColorMap[drawColorMap<br/>カラーマップ]
        Particles[Particles<br/>鉄粉シミュレーション]
        Render[render<br/>メインループ]
        Events[Event Handlers<br/>ドラッグ/回転/削除]
    end

    Toolbar -->|ボタンクリック| Events
    Events -->|状態更新| State
    State -->|磁石データ| MagnetClass
    MagnetClass -->|極位置| FieldCalc
    FieldCalc -->|磁場ベクトル| FieldLines
    FieldCalc -->|磁場強度| ColorMap
    FieldCalc -->|磁場方向| Particles
    Render -->|描画| Canvas
    FieldLines -->|描画| Render
    ColorMap -->|描画| Render
    Particles -->|描画| Render
```

## 物理モデル

### 磁気双極子モデル

2D簡略化モデルを使用:

```mermaid
graph LR
    N[N極<br/>正の磁荷] -->|磁力線| Space[空間]
    Space -->|磁力線| S[S極<br/>負の磁荷]
```

各点での磁場ベクトル B は、N極からの寄与（外向き）とS極からの寄与（内向き）の合成:

- N極: B = +k × r̂ / r²
- S極: B = -k × r̂ / r²

ここで k は極の強さ、r̂ は極から観測点への単位ベクトル、r は距離。

### 磁力線の描画アルゴリズム

```mermaid
sequenceDiagram
    participant N as N極
    participant P as 現在位置
    participant F as 磁場計算
    participant S as S極

    N->>P: 開始点を設定
    loop 最大500ステップ
        P->>F: 磁場ベクトルを計算
        F->>P: B(x, y)
        P->>P: ベクトル方向に3px進む
        alt S極に到達
            P->>S: 線を終了
        else 境界外
            P->>P: 線を終了
        end
    end
```

## 表示モード

| モード | 説明 | 計算負荷 |
|--------|------|---------|
| 磁力線 | N極から出てS極に入る流線 | 中 |
| カラーマップ | 磁場強度を色で表示 | 高 |
| 鉄粉 | パーティクルが磁場方向に整列 | 中 |

## インタラクション

```mermaid
stateDiagram-v2
    [*] --> Idle

    Idle --> Dragging: マウスダウン on 磁石
    Dragging --> Idle: マウスアップ

    Idle --> Rotating: ダブルクリック on 磁石
    Rotating --> Idle: 回転完了（45°）

    Idle --> DeleteMode: 削除ボタン押下
    DeleteMode --> Idle: 削除ボタン再押下
    DeleteMode --> Idle: 磁石クリック（削除実行）
```
