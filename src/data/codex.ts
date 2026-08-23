export interface CodexEntry {
  id: string;
  category: 'topology' | 'layout' | 'metrics' | 'puzzle';
  title: string;
  subtitle: string;
  icon: string;
  summary: string;
  mathConcept: string;
  gameApplication: string;
  tags: string[];
}

export const CODEX_ENTRIES: CodexEntry[] = [
  // --- 1. 幾何グラフと通路生成 (Topology) ---
  {
    id: 'delaunay',
    category: 'topology',
    title: 'Delaunay 三角形分割 (Delaunay Triangulation)',
    subtitle: '平面上で通路同士が交差しない自然な隣接グラフの基盤',
    icon: '📐',
    summary:
      '平面上の部屋ノード群に対して、どの3点で作られる三角形の外接円の中にも他の点が含まれない（空円性）ように辺を張る幾何アルゴリズムです。',
    mathConcept:
      'ボロノイ図（Voronoi Diagram）の双対グラフ（Dual Graph）であり、最小角を最大化する性質を持つため、細長いつぶれた三角形ができにくく、均等で自然な近傍接続網を生成します。',
    gameApplication:
      '部屋同士の通路候補として用いることで、通路が交差してプレイヤーが混乱するのを防ぎ、かつ最短全域木（MST）と組み合わせることで孤立部屋のない完全なダンジョン網を構築できます。',
    tags: ['幾何グラフ', '外接円', '空円性', 'ボロノイ図'],
  },
  {
    id: 'gabriel',
    category: 'topology',
    title: 'Gabriel グラフ (Gabriel Graph)',
    subtitle: '二点間の直径円テストによるバランスの良い接続網',
    icon: '⭕',
    summary:
      '2つのノードを結ぶ線分を直径とする円（閉円板）の中に、他のノードが1つも存在しない場合のみエッジを残す幾何グラフです。',
    mathConcept:
      'Delaunay 三角形分割の部分グラフであり、相対近傍グラフ（RNG）の上位グラフ（RNG ⊆ Gabriel ⊆ Delaunay）にあたります。Delaunayよりも適度にエッジが間引かれます。',
    gameApplication:
      'Delaunayほど密すぎず、かつ探索ルートの選択肢（適度なループ）が残るため、バランスの取れた王道ローグライクダンジョンの通路網に最適です。',
    tags: ['幾何グラフ', '直径円テスト', '部分グラフ'],
  },
  {
    id: 'rng',
    category: 'topology',
    title: '相対近傍グラフ (Relative Neighborhood Graph / RNG)',
    subtitle: 'レンズ領域の空判定によるスリムな一本道・枝分かれ構造',
    icon: '🌙',
    summary:
      '2つのノード p, q の距離を半径として描いた2つの円が重なり合う「レンズ状（三日月状）の領域」に、他のノードが存在しない場合のみエッジを結びます。',
    mathConcept:
      'Gabriel グラフよりもさらに厳しい条件でエッジを間引くため、最小全域木（MST）に極めて近い、非常にスリムで無駄なループの少ない幾何骨格が得られます。',
    gameApplication:
      '一本道や分岐の先に行き止まりがあるような「洞窟（Cavern）」や「細長い地下遺跡」のようなダンジョンを生成する際に劇的な効果を発揮します。',
    tags: ['幾何グラフ', 'レンズ領域', 'スリム骨格', '洞窟生成'],
  },
  {
    id: 'mst',
    category: 'topology',
    title: '最小全域木 (Minimum Spanning Tree / MST)',
    subtitle: 'すべての部屋が100%接続される骨格の保証',
    icon: '🌲',
    summary:
      'グラフ内のすべての頂点を、閉路（ループ）を作らずに最小のエッジコスト（距離）で接続する木構造（Spanning Tree）です。',
    mathConcept:
      'クラスカル法（Kruskal）やプリム法（Prim）により O(E log V) で計算されます。幾何グラフから MST を抽出し、そこへ指定割合（Loop Rate）の余剰エッジを戻すことでダンジョン網が完成します。',
    gameApplication:
      '孤立した到達不能部屋が生まれるのを数学的に完全に防ぎ、ダンジョンの基本骨幹（一本の太い幹と枝葉）を確実に保証します。',
    tags: ['全域木', '連結性保証', 'Kruskal法', '基盤構造'],
  },

  // --- 2. 部屋配置レイアウト (Layout) ---
  {
    id: 'sugiyama',
    category: 'layout',
    title: 'Sugiyama 階層レイアウト (Sugiyama Layered Layout)',
    subtitle: '進行方向と階層深さを意識した Slay the Spire 風の美しい整列',
    icon: '🪜',
    summary:
      '日本の情報科学者・杉山恒造氏らが1981年に発表した、DAG（有向非巡回グラフ）の階層的描画アルゴリズムです。入口から出口への流れを整然と可視化します。',
    mathConcept:
      '①サイクル除去 ➔ ②レイヤー割り当て（最長経路・最短距離） ➔ ③交差削減（Barycenter / Medianヒューリスティックによるノード並び替え） ➔ ④X座標最適化の4フェーズで計算されます。',
    gameApplication:
      '『Slay the Spire』やローグライク RPG のように、「手前（浅い階層）から奥（ボス部屋）へ向かって分岐・合流しながら進む」進行型マップを描画するのに最適です。',
    tags: ['階層描画', '交差削減', 'DAG', 'Slay the Spire', '進行感'],
  },
  {
    id: 'fruchterman_reingold',
    category: 'layout',
    title: 'Fruchterman-Reingold (力学モデル)',
    subtitle: 'バネとクーロン力による自然で均等なノード自己組織化',
    icon: '⚛️',
    summary:
      'ノード間に反発力（電荷のようなクーロン力）、エッジ間に引力（フックの法則に基づくバネ力）を仮想的に働かせ、系全体のエネルギーが最小になる平衡状態を求めるアルゴリズムです。',
    mathConcept:
      '各反復ステップで温度（Temperature / アニーリング冷却係数）を下げながらノード位置を更新し、局所解に捕らわれずに均等なエッジ長とノード分散を実現します。',
    gameApplication:
      '有機的で広がりのある自然な迷宮・地下要塞のマップを生成する際の標準レイアウトとして優れています。',
    tags: ['力学モデル', '物理シミュレーション', '自己組織化'],
  },
  {
    id: 'kamada_kawai',
    category: 'layout',
    title: 'Kamada-Kawai (応力分散モデル)',
    subtitle: 'グラフ理論的最短距離を幾何学的ユークリッド距離に忠実再現',
    icon: '🎯',
    summary:
      '東京大学の鎌田・河合両氏が1989年に発表したアルゴリズムで、グラフ上の最短経路距離（Graph Distance）と画面上の幾何距離の誤差（応力エネルギー）を最小化します。',
    mathConcept:
      '全点対最短経路を事前計算し、各ノードペアの理想距離に対するバネの歪みエネルギーをニュートン・ラフソン法で順次最小化していきます。',
    gameApplication:
      '「グラフ上で近い部屋は画面上でも近く、遠い部屋は画面上でも遠い」という直感的な距離感が極めて正確に保たれるため、探索の直感性に優れます。',
    tags: ['応力モデル', '最短距離保存', 'Kamada-Kawai'],
  },

  // --- 3. グラフ理論指標 (Metrics) ---
  {
    id: 'betweenness',
    category: 'metrics',
    title: '媒介中心性 (Betweenness Centrality)',
    subtitle: '「交通の要所」を数値化 — 鍵部屋・関門の選定',
    icon: '🌉',
    summary:
      'グラフ内のあらゆるノードペア間の最短経路のうち、その部屋ノードが何回通過されているかの割合（経由頻度）を表す指標です。',
    mathConcept:
      'C_B(v) = ∑_{s≠v≠t} (σ_{st}(v) / σ_{st})。Brandes のアルゴリズムにより O(V・E) で高速計算されます。',
    gameApplication:
      'Betweenness が高い部屋は「迂回できない交通の要衝」です。ここに強敵（中ボス）や重要ギミック、または探索の寄り道に「鍵（Key）」を配置することでゲームの進行にメリハリがつきます。',
    tags: ['中心性', '最短経路', '要衝判定', '鍵部屋選定'],
  },
  {
    id: 'closeness',
    category: 'metrics',
    title: '近接中心性 (Closeness Centrality)',
    subtitle: '「どこからでも最もアクセスしやすい中心」 — ショップ・休憩所',
    icon: '📍',
    summary:
      'その部屋からダンジョン内の他のすべての部屋までの最短距離の合計の逆数です。値が大きいほど、ダンジョンの「真の中心地」に位置します。',
    mathConcept:
      'C_C(v) = (N - 1) / ∑_{u≠v} dist(v, u)。すべてのノードへの平均距離が最も短いノードが最大値を取ります。',
    gameApplication:
      '冒険の途中で何度も立ち寄りたい「ショップ（Shop）」や「セーフハウス・休憩所（Rest）」を配置するのに最も理想的なロケーションを数学的に決定できます。',
    tags: ['中心性', 'アクセス性', 'ショップ選定', '拠点'],
  },
  {
    id: 'pagerank',
    category: 'metrics',
    title: 'PageRank (ランダムウォーク重要度)',
    subtitle: '人の流れが集まる防衛拠点 — 警備詰所',
    icon: '📈',
    summary:
      'Google の創業者らが開発したアルゴリズムで、ランダムに歩き回る探索者がその部屋に滞在する確率（定常分布）を表します。',
    mathConcept:
      'PR(u) = (1 - d)/N + d * ∑_{v ∈ In(u)} (PR(v) / OutDegree(v))。遷移行列の主固有ベクトル（Power Iteration法）により収束計算されます。',
    gameApplication:
      'PageRank の高い部屋は「通路が集中し、パトロールや人の出入りが最も盛んな場所」です。ダンジョンの「警備詰所（Guard Post）」や防衛モンスターの配置に最適です。',
    tags: ['PageRank', '定常分布', '警備室', 'トラフィック'],
  },
  {
    id: 'articulation',
    category: 'metrics',
    title: '関節点 / 切断点 (Articulation Points / Cut-Vertices)',
    subtitle: 'その部屋を塞ぐとダンジョンが分断される絶対の関門',
    icon: '⚠️',
    summary:
      'そのノード（部屋）をグラフから取り除くと、グラフの連結成分の数が増加する（ダンジョンが2つ以上の孤立エリアに分断されてしまう）ノードです。',
    mathConcept:
      'Tarjan の深さ優先探索（DFS）アルゴリズムに基づき、後戻り辺（Back-edge）を持たない探索木の分岐点として O(V + E) で検出されます。',
    gameApplication:
      '関節点は「絶対に迂回できないチョークポイント」です。ここを封鎖する扉（Gate）や中ボス（Mid-Boss）を配置することで、エリア間の進行制限（ゲートキーピング）が完璧に機能します。',
    tags: ['切断点', 'チョークポイント', 'Tarjan法', '中ボス配置'],
  },
  {
    id: 'community',
    category: 'metrics',
    title: 'コミュニティ検出 (Louvain Multilevel)',
    subtitle: 'モジュラリティ最大化によるバイオーム（区画）の自動クラスタリング',
    icon: '🏞️',
    summary:
      'グラフ内の「内部で密に通路が繋がり合い、外部とは疎にしか繋がっていない部屋の塊（コミュニティ）」を自動検出する教師なしクラスタリング手法です。',
    mathConcept:
      'ネットワークのモジュラリティ（Modularity Q）の増加量を貪欲に最大化する2フェーズ（局所移動 ➔ 縮約）を階層的に繰り返します。',
    gameApplication:
      '同じコミュニティに属する部屋群を「溶岩工房区画」「地下水脈エリア」「古代礼拝堂」などのバイオームに一括設定することで、自然なエリア分け・テーマ分けが自動で行われます。',
    tags: ['コミュニティ検出', 'Louvain法', 'モジュラリティ', 'バイオーム'],
  },

  // --- 4. ゲームパズル生成 (Puzzle) ---
  {
    id: 'lock_key',
    category: 'puzzle',
    title: '橋（Bridges）を用いたデッドロックフリー鍵パズル',
    subtitle: '数学的に「詰み」が発生しないロック＆キーの自動生成',
    icon: '🗝️',
    summary:
      'グラフの橋（切断辺: その通路を断つと領域が分断されるエッジ）に施錠扉を配置し、扉を遮断した状態でスタートから到達可能な手前側エリアにのみ鍵を配置するパズル生成手法です。',
    mathConcept:
      '橋 e=(u, v) を除外した部分グラフ G - {e} において、Start(0) と同一連結成分 S_accessible 内から鍵部屋を選定します。下流（v側）には鍵を絶対に置かないため、因果律（DAG）が厳密に成立します。',
    gameApplication:
      '「鍵を取る前には扉の先へ進めないが、鍵は必ず手に入る」というデッドロック（詰み状態）が 100% 起こらない、ローグライクやゼルダの伝説のような美しい探索パズルが自動生成されます。',
    tags: ['橋 (Bridges)', 'ロック＆キー', 'デッドロックフリー', '因果律'],
  },
];
