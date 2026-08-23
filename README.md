# 🏰 Dungeon Graph

グラフ理論（`igraph`）を活用したプロシージャル・マルチフロア・ダンジョンジェネレーター＆インタラクティブ可視化ツール。

---

## 🚀 開発クイックスタート

### 前提条件
- **Node.js** (v18+)
- **Go** (v1.22+)
- **Air**（Go ホットリロードツール）
  ```bash
  go install github.com/air-verse/air@latest
  ```

### ワンコマンドで起動（推奨）

```bash
npm run dev
```

このコマンド 1 つで **バックエンド（Air）** と **フロントエンド（Vite）** が同時にホットリロード付きで立ち上がります。

* 🌐 **開発画面 URL**: [http://localhost:5173](http://localhost:5173)
* ⚙️ **API サーバー**: `http://localhost:8080` (Vite から自動でプロキシされます)

---

## 🔄 ホットリロードと開発アーキテクチャ

```
[ ブラウザ ]
    │ (http://localhost:5173)
    ▼
[ Vite Dev Server (5173) ] ── (HMR: フロントエンド変更を即座にブラウザ反映)
    │
    │ /api/* をプロキシ
    ▼
[ Go API Server (8080) / Air ] ── (.go 変更時に自動リビルド & 再起動)
```

- **フロントエンドの修正** (`src/**/*`):
  - 保存した瞬間に Vite の HMR (Hot Module Replacement) により **画面リロード不要で即時反映** されます。
- **バックエンドの修正** (`dungeon/*.go`, `main.go`):
  - 保存時に `air` が変更を検知して **自動で Go サーバーを再ビルド & 再起動** します。
- **`//go:embed` について**:
  - `main.go` の `embed` は本番単体配布用です。開発中（`localhost:5173` 経由）は `embed` や `dist/` の再ビルドを気にする必要はありません。

---

## 📜 利用可能なスクリプト

| コマンド | 説明 |
| :--- | :--- |
| `npm run dev` | **[推奨]** Go (Air) と Vite を同時起動してホットリロード開発を開始 |
| `npm run dev:frontend` | Vite 開発サーバーのみ起動 (`localhost:5173`) |
| `npm run dev:backend` | Air による Go バックエンドのみ起動 (`localhost:8080`) |
| `npm run build` | フロントエンドを `dist/` にビルド |
| `npm run build:server` | フロントエンドをビルドし、単一実行バイナリ `./dungeon-server` を生成 |
| `npm test` | フロントエンドの単体テスト (Vitest) を実行 |
| `npm run test:go` | Go パッケージの単体テストを実行 |
| `npm run check` | TypeScript 型チェック + Vitest テストを実行 |

---

## 📦 単一バイナリの本番ビルド & 実行

フロントエンドの静的アセットを Go バイナリ内に埋め込み（`embed`）、単体で動作するサーバーを生成します。

```bash
# ビルド
npm run build:server

# 実行
./dungeon-server
```
起動後、ブラウザで [http://localhost:8080](http://localhost:8080) を開くと完全な UI と API が動作します。

---

## 🛠️ 主な機能

- **マルチフロア・ダンジョン生成**:
  - 階層ごとのノード生成と階段（Stairs Up / Down）による階層間接続
  - ループ率（サイクル生成）の動的制御
- **グラフ理論による役割割り当て & 解析**:
  - 中心性指標（Betweenness, Closeness, PageRank）
  - 関節点（Articulation Points）の検出による重要拠点の自動配置
  - ボス・鍵・宝物庫・ショップ・休憩所のトポロジーに基づく自動配置
- **可視化 & インスペクター**:
  - 2D Canvas ビュー & 3D ビュー（レイヤー表示）
  - 各種グラフ描画アルゴリズム（Fruchterman-Reingold, Kamada-Kawai など）
  - メインパス（クリティカルパス）ハイライト表示
- **エクスポート**:
  - **GraphML**（Gephi や yEd などのグラフ解析ツール用）
  - **Tiled JSON**（Tiled Map Editor や各種ゲームエンジン用）
