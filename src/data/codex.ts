export interface AlgorithmDetail {
  id: string;
  name: string;
  badge: string;
  description: string;
  visualEffect: string;
  bestFor: string;
}

export interface GuideSection {
  id: 'topology' | 'layout';
  title: string;
  description: string;
  items: AlgorithmDetail[];
}

export const ALGORITHM_GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'topology',
    title: '通路生成アルゴリズム (Topology)',
    description:
      '部屋ノード同士をどのような幾何学的ルールで接続し、通路（廊下）を張るかを決定します。交差の有無やループの多さ、ダンジョン全体の骨格に直接影響します。',
    items: [
      {
        id: 'delaunay',
        name: 'Delaunay 三角形分割 (標準・交差なし)',
        badge: '標準・王道',
        description:
          '平面上の部屋同士で三角形網を作り、どの三角形の外接円にも他の点が含まれないように通路候補を張るアルゴリズムです。',
        visualEffect:
          '通路同士が絶対に交差せず、適度に網目状に広がる、最も自然で美しい王道ダンジョンが生成されます。',
        bestFor: '一般的な探索型ローグライクや、迷路のように適度に分岐・合流があるマップに最適です。',
      },
      {
        id: 'gabriel',
        name: 'Gabriel グラフ (均等接続・バランス型)',
        badge: 'バランス型',
        description:
          '2つの部屋を結ぶ線分を直径とする円の中に、他の部屋が1つも存在しない場合のみ通路を結ぶアルゴリズムです。',
        visualEffect:
          'Delaunay よりも長すぎる遠回りの通路が間引かれ、すっきりとまとまりのある接続網になります。',
        bestFor: '無駄なループを減らしつつ、複数の進行ルートを残したい整然とした地下要塞や神殿に最適です。',
      },
      {
        id: 'relative_neighborhood',
        name: '相対近傍グラフ RNG (スリム骨格・一本道)',
        badge: '一本道・洞窟風',
        description:
          '2つの部屋の距離を半径とする2つの円が重なるレンズ領域に、他の部屋が1つもない場合のみ通路を結ぶ、非常に厳しい間引きルールです。',
        visualEffect:
          'ループがほとんどなくなり、一本の太い幹から枝分かれするような、細長くスリムな骨格になります。',
        bestFor: '一本道を進みながら途中の分岐小部屋を探索していくような、細長い洞窟や一本道ダンジョンに最適です。',
      },
      {
        id: 'knn',
        name: 'k-NN 近傍 (網目状)',
        badge: '網目状',
        description:
          '各部屋からユークリッド距離が近い k 個の部屋へ機械的に通路を張るシンプルな近傍接続です。',
        visualEffect:
          '部屋の配置によっては通路同士が交差することがあり、網目状に密に絡み合うマップになります。',
        bestFor: '通路が入り組んだスラム街や、複雑怪奇な迷宮を意図して作りたい場合に適しています。',
      },
    ],
  },
  {
    id: 'layout',
    title: '部屋配置レイアウト (Layout)',
    description:
      '部屋の位置関係や距離感をどのように画面上に整列・配置するかを決定します。探索の進行感やダンジョンの全体的な形状に影響します。',
    items: [
      {
        id: 'fruchterman_reingold',
        name: 'Fruchterman-Reingold (力学モデル)',
        badge: '有機的・広がり',
        description:
          '部屋同士に反発力、通路に引力（バネ）を働かせ、物理シミュレーションによって全体のバランスが釣り合う位置に整列させます。',
        visualEffect:
          '部屋同士が均等に散らばり、中央から放射状・有機的に広がる美しいマップになります。',
        bestFor: '自然な広がりを持つ地下迷宮や、全方位に探索を広げるオープンなダンジョンに最適です。',
      },
      {
        id: 'kamada_kawai',
        name: 'Kamada-Kawai (応力分散モデル)',
        badge: '距離感の忠実再現',
        description:
          '「部屋同士の通路ステップ数（グラフ上の最短距離）」と「画面上の見た目の距離」の誤差を最小化するように配置します。',
        visualEffect:
          '通路で繋がっている部屋は近くに、何部屋も経由しないと行けない部屋は遠くに、直感通りの距離感で並びます。',
        bestFor: '見た目の距離感と実際の探索歩数が一致するため、マップとしての把握のしやすさを重視したい場合に最適です。',
      },
      {
        id: 'sugiyama',
        name: 'Sugiyama 階層レイアウト (進行DAG)',
        badge: 'Slay the Spire風',
        description:
          'スタート地点からの距離に応じて階層（レイヤー）を割り当て、入口から奥の部屋へ向かって一方向に進むよう整然と階層化します。',
        visualEffect:
          '左から右（または手前から奥）へ向かって、一本の進行軸に沿って分岐・合流が綺麗に並ぶタワー状・フローチャート状の配置になります。',
        bestFor: '『Slay the Spire』のような進行型マップや、階層の深さ・攻略順序を分かりやすく見せたい場合に最適です。',
      },
      {
        id: 'random',
        name: 'Random (完全ランダム)',
        badge: 'ランダム配置',
        description:
          '部屋の座標を幾何アルゴリズムで最適化せず、ランダムに散布された初期位置のまま表示します。',
        visualEffect:
          '部屋の重なりや通路の交差が発生しやすく、カオスで無秩序な見た目になります。',
        bestFor: 'グラフレイアウトによる最適化の効果を比較・検証したい時の基準（ベースライン）として使われます。',
      },
    ],
  },
];
