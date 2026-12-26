// ============================================================
// ▼▼▼ 作品リスト管理エリア ▼▼▼
// ------------------------------------------------------------
// 【フォルダ構成ルール】
//   images/kurima/          ← カバー画像（タイル一覧に使う1枚）をここに置く
//   images/kurima/作品名/   ← 詳細画像（複数枚）をここに置く
//
// 【設定項目】
//   image  : カバー画像パス（タイルに表示される1枚）
//   images : 詳細ページのサムネイルに並べる画像リスト（省略可）
//            → images/kurima/作品フォルダ/ に入れた画像を指定する
//   name   : 作品名（\n で改行）
//   desc   : 説明文
// ============================================================

// 全作品のマスターリスト
const MASTER_PRODUCTS = [
  {
    id: 'ハイレグモアイ_master',
    image: 'images/kurima/ハイレグモアイ_master.jpg',
    images: [
      'images/kurima/ハイレグモアイ_master/ハイレグモアイ_master.jpg',
    ],
    name: 'ハイレグモアイ master',
    desc: '',
  },

  {
    id: 'ChatGPT 画像 2026年11月5日 20_27_08-1',
    image: '',
    name: 'ChatGPT 画像 2026年11月5日 20 27 08-1',
    desc: '',
  },

  {
    id: 'trio_collab',
    isDev: true,
    image: 'images/kurima/trio_collab/trio_collab_master.jpg',
    images: [
      'images/kurima/trio_collab/trio_collab_master.jpg',
      'images/kurima/trio_collab/trio_collab_desk.jpg',
    ],
    name: '哀愁ズッ友トリオ',
    desc: '考えるモアイ・含み損モアイ・諦めたモアイのコラボセット。',
  },

  {
    id: 'moai_Noliferobot',
    image: 'images/kurima/moai_Noliferobot.jpg',
    name: '人生ままならぬロボット',
    desc: '複数バリエーションを予定してはいるが、ひとまず爆誕。',
  },

  {
    id: 'mark2_blight',
    image: 'images/kurima/mark2_blight.jpg',
    name: 'モアイロボmark2_怪しく光るver.',
    desc: 'パッケージデザインのモアイロボカラーリングを再現！！やってみたかった！！\nさらに暗闇でじわぁっと光ります！！\nデザフェスの暗いブースにもってこいでしょ！！\n激アツな仕上がりとなりました。\n\n細かなカラーリング違いを用意してます。作者の気分です！',
  },

  {
    id: 'moai_giveup',
    image: 'images/kurima/moai_giveup.jpg',
    images: [
      'images/kurima/moai_giveup.jpg',
    ],
    name: 'あきらめたモアイ',
    desc: 'この世の摂理を受けいれた。\n足掻いても無駄。あきらめた。',
  },

  {
    id: 'moai_loscut',
    image: 'images/kurima/moai_loscut/studio/含み損モアイ_master.png',
    images: [
      'images/kurima/moai_loscut/studio/含み損モアイ_master.png',
    ],
    name: 'うなだれているモアイ',
    desc: 'うなだれてるモアイ\nそれはまるで相場で大負けしたような様子。\nロスカットモアイ🗿',
  },

  {
    id: 'moai_highleg',
    image: 'images/kurima/moai_highleg/studio/ハイレグモアイ_master.png',
    images: [
      'images/kurima/moai_highleg/studio/ハイレグモアイ_master.png',
    ],
    name: 'ハイレグモアイ',
    desc: 'もはや変態を超えた変態ハイレグモアイ\\nペン立てとかなにか物立て。\\n受付とかのペン立てに使うのがいいかも\\n(知らんけど)🗿\\nシャチハタ立てサイズも検討している。',
  },

  {
    id: 'nitto_osuwari_moai_penstand',
    image: 'images/kurima/nitto_osuwari_moai_penstand.jpg',
    images: [
      'images/kurima/nitto_osuwari_moai_penstand.jpg',
    ],
    name: 'ニットおすわりモアイペン立て',
    desc: 'ニット版(冬仕様）',
  },

  {
    id: 'macho_moai_keyholder',
    image: 'images/kurima/macho_moai_keyholder.jpg',
    images: [
      'images/kurima/macho_moai_keyholder.jpg',
    ],
    name: 'まっちょモアイキーホルダー',
    desc: '',
  },

  {
    id: 'moai_dance_test',
    image: 'images/kurima/moai_dance_test.jpg',
    images: [
      'images/kurima/moai_dance_test.jpg',
    ],
    name: 'ダンシングモアイ_テスト',
    desc: '',
  },

  {
    id: 'dot_osuwari_keyholder',
    image: 'images/kurima/dot_osuwari_keyholder/cover.jpg',
    images: [
      'images/kurima/dot_osuwari_keyholder/cover.jpg',
      'images/kurima/dot_osuwari_keyholder.jpg',
    ],
    name: 'おすわりドットキーホルダー',
    desc: 'ドット風でかわよい',
  },
  {
    image: 'images/kurima/moai_robo_mk2_gray.jpg',
    images: [
      'images/kurima/moai_robo_mk2/movie.mp4',
      'images/kurima/moai_robo_mk2_gray.jpg',
      'images/kurima/moai_robo_mk2/hat_01.png',
      'images/kurima/moai_robo_mk2/hat_02.png',
      'images/kurima/moai_robo_mk2/hat_03.png',
      'images/kurima/moai_robo_mk2/hat_04.png',
      'images/kurima/moai_robo_mk2/duo_01.png',
      'images/kurima/moai_robo_mk2/duo_02.png',
      'images/kurima/moai_robo_mk2/parts_01.png',
      'images/kurima/moai_robo_mk2/parts_02.png',
      'images/kurima/moai_robo_mk2/parts_03.png',
      'images/kurima/moai_robo_mk2/parts_04.png',
      'images/kurima/moai_robo_mk2/hand_01.png',
      'images/kurima/moai_robo_mk2/hand_02.png',
      'images/kurima/moai_robo_mk2/laying_01.png',
      'images/kurima/moai_robo_mk2/action_01.png',
      'images/kurima/moai_robo_mk2/action_02.png',
      'images/kurima/moai_robo_mk2/action_03.png',
      'images/kurima/moai_robo_mk2/stand_01.png',
      'images/kurima/moai_robo_mk2/stand_02.png',
      'images/kurima/moai_robo_mk2/stand_03.png',
      'images/kurima/moai_robo_mk2/stand_04.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_23.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_24.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_25.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_26.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_27.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_28.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_29.png',
    ],
    name:  'MOAI ROBO MARK 2',
    desc:  '酒よりヨーグルト好きなモアイロボット。組み立て式フィギュア。カラーバリエーションあり。'
  },
  {
    image: 'images/kurima/moai_robo_mk2_blue.png',
    name:  'MOAI ROBO MARK 2\nblue edition',
    desc:  'ブルーカラーの限定カラー版。箱付き。'
  },
  {
    image: 'images/kurima/moai_robo_mk2_pink.png',
    name:  'MOAI ROBO MARK 2\npink edition',
    desc:  'ピンクカラーの限定カラー版。箱付き。'
  },
  {
    image: 'images/kurima/moai_robo_mk2_trio.jpg',
    name:  'MOAI ROBO MARK 2\n- TRIO EDITION -',
    desc:  'ブルー・グレー・ピンクの3体セット。'
  },
  {
    image: 'images/kurima/moai_robo_mk2_gold.jpg?v=20260520_3',
    images: [
      'images/kurima/moai_robo_mk2_gold.jpg?v=20260520_3',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_01.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_02.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_03.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_04.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_05.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_06.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_07.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_08.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_09.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_10.png',
      'images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_11.png',
    ],
    name:  'ヨーグルト好きモアイロボ\nmark2 EXゴールド',
    desc:  '黄金に輝く特別なモアイロボ。'
  },
  {
    image: 'images/kurima/moai_robo_mk2_gold/moai_robo_stand.png?v=20260520',
    images: [
      'images/kurima/moai_robo_stand/movie.mp4',
      'images/kurima/moai_robo_mk2_gold/moai_robo_stand.png?v=20260520',
      'images/kurima/moai_robo_stand/stand_01.jpg',
      'images/kurima/moai_robo_stand/IMG_9547_studio.png',
      'images/kurima/moai_robo_stand/IMG_9553_studio.png',
      'images/kurima/moai_robo_stand/IMG_9556_studio.png',
      'images/kurima/moai_robo_stand/IMG_9560_studio.png',
      'images/kurima/moai_robo_stand/IMG_9561_studio.png',
      'images/kurima/moai_robo_stand/IMG_9562_studio.png',
      'images/kurima/moai_robo_stand/IMG_9564_studio.png',
      'images/kurima/moai_robo_stand/moai_robo_mk2_gold_01.png',
      'images/kurima/moai_robo_stand/moai_robo_mk2_gold_03.png',
      'images/kurima/moai_robo_stand/moai_robo_mk2_gold_09.png',
    ],
    name:  'モアイロボMark2専用スタンド',
    desc:  'モアイロボMark2専用スタンドは、\nMoataro博士により試験開発された支援装備（試作機）です。\n\n好きな角度で浮かせて飾れる、\n可変スタンド。\n\n空中浮遊、\nジャンプ、\n大気圏突入、\n撃墜シーンまで。\n\n思いつくまま、\nさまざまな場面を再現できます。\n\n立たせるだけじゃない、\n遊べるモアイロボへ。\n確実にニヤけます🗿\n\n以下いずれかの条件達成で、\nスタンド1基を特典支給します。\n\n・モアイロボシリーズを2体以上ご購入\n・モアイロボ EX Gold Edition MARK2購入\n　かつヨーグルトランEXの秘密のアクセスキー所持\n・「モアイを避けろゲーム」\n　岩田モア夫の最高スコア（現時点1087）更新\n\n条件外の方は、\n単体500円（予定）にて購入可能です。\n（一人1個まで）\n\n数量限定のため、\nなくなり次第終了です。\n\n※デザフェス会場当日購入者対象\n※過去購入者・今後フリマ購入者向け条件も順次対応予定'
  },
  {
    image: 'images/kurima/moai_robo_yogurt_lover.jpg',
    images: [
      'images/kurima/moai_robo_yogurt_lover/movie.mp4',
      'images/kurima/moai_robo_yogurt_lover.jpg',
      'images/kurima/moai_robo_yogurt_lover/yogurt_01.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_02.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_03.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_04.jpg',
      'images/kurima/moai_robo_yogurt_lover/yogurt_05.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_06.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_07.png',
      'images/kurima/moai_robo_yogurt_lover/yogurt_08.png',
      'images/kurima/moai_robo_yogurt_lover/moai_robo_yogurt_lover_11.png',
      'images/kurima/moai_robo_yogurt_lover/moai_robo_yogurt_lover_12.png',
    ],
    name:  'MOAI ROBO\n-Yogurt Lover-',
    desc:  '初代モアイロボ。1/144スケール。ヨーグルトを持った愛らしいフィギュア。'
  },
  {
    image: 'images/kurima/moai_robo_strawmilk.jpg',
    images: [
      'images/kurima/moai_robo_strawmilk/movie.mp4',
      'images/kurima/moai_robo_strawmilk.jpg',
      'images/kurima/moai_robo_strawmilk/strawmilk_01.png',
      'images/kurima/moai_robo_strawmilk/strawmilk_02.png',
      'images/kurima/moai_robo_strawmilk/strawmilk_03.png',
      // Duo画像など関連しそうなものもMk2フォルダから参照可能にする
      'images/kurima/moai_robo_mk2/moai_robo_mk2_26.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_27.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_28.png',
      'images/kurima/moai_robo_mk2/moai_robo_mk2_29.png',
    ],
    name:  'MOAI ROBO\n-Strawmilk Lover-',
    desc:  'いちごミルクが大好きなモアイロボ。1/144スケール。'
  },
  {
    image: 'images/kurima/nomidakure_moai_robo.jpg',
    images: [
      'images/kurima/nomidakure_moai_robo.jpg',
      'images/kurima/nomidakure_moai_robo/nomidakure_01.png',
      'images/kurima/nomidakure_moai_robo/nomidakure_02.png',
      'images/kurima/nomidakure_moai_robo/nomidakure_03.png',
    ],
    name:  'のみだくれ\nモアイロボ',
    desc:  '-Drunk Moai Robot- ヨーグルト片手に飲んだくれ。'
  },
  {
    image: 'images/kurima/keychain.jpg',
    images: [
      'images/kurima/keychain/movie.mp4',
      'images/kurima/keychain.jpg',
      'images/kurima/keychain/detail_01.jpg',
      'images/kurima/keychain/detail_02.jpg',
      'images/kurima/keychain/detail_03.png',
      'images/kurima/keychain/detail_04.png',
      'images/kurima/keychain/detail_05.png',
      'images/kurima/keychain/detail_06.png',
      'images/kurima/keychain/detail_07.png',
    ],
    name:  'モアイロボ ヨーグルトランEX\nカートリッジキーホルダー',
    desc:  'スマホをかざすと遊べる！(NFC対応スマホのみ)\nゲームカートリッジ型キーホルダー。\n\n5/17 メジャーアップデート実施！！！🗿\nモアイロボmk2が参戦！！難易度が爆上がりました。\n\nヨーグルトが大好きなモアイロボがひたすら走ります。\nラストステージは、おすわりモアイをぶん投げる作者(私)と戦えます。',
    demoUrl: 'https://moai-demo-game.vercel.app/'
  },
  {
    image: 'images/kurima/glasses_stand.jpg',
    images: [
      'images/kurima/glasses_stand/movie.mp4',
      'images/kurima/glasses_stand.jpg',
    ],
    name:  'まちょい モアイな\nメガネスタンド',
    desc:  '頭にはメガネクロス付き。マッチョなモアイがメガネをがっしりホールド。'
  },
  {
    id: 'macho_moai_pen',
    image: 'images/kurima/macho_moai_pen/studio/まっちょモアイペン立て_master.png',
    images: [
      'images/kurima/macho_moai_pen/studio/まっちょモアイペン立て_master.png',
      'images/kurima/macho_moai_pen/detail_01.png',
      'images/kurima/macho_moai_pen/detail_02.png',
      'images/kurima/macho_moai_pen/detail_03.png',
      'images/kurima/macho_moai_pen/detail_04.png',
    ],
    name:  'マッチョな\nモアイペン立て',
    desc:  'しがないマッチョ。パワーッ!!!'
  },
  {
    image: 'images/kurima/nukayorokobi_moai_pen.jpg',
    images: [
      'images/kurima/nukayorokobi_moai_pen.jpg',
      'images/kurima/nukayorokobi_moai_pen/nukayorokobi_01.png',
      'images/kurima/nukayorokobi_moai_pen/nukayorokobi_02.png',
      'images/kurima/nukayorokobi_moai_pen/nukayorokobi_03.png',
      'images/kurima/nukayorokobi_moai_pen/nukayorokobi_04.png',
      'images/kurima/nukayorokobi_moai_pen/nukayorokobi_05.jpg',
    ],
    name:  'ぬか喜び\nモアイペン立て',
    desc:  '作者のクリスマスの悲劇を再現。ゲームカートリッジ付き。スマホをかざすと遊べます。'
  },
  {
    image: 'images/kurima/positive_moai_pen.jpg',
    images: [
      'images/kurima/positive_moai_pen.jpg',
      'images/kurima/positive_moai_pen/positive_moai_hachimaki.png',
      'images/kurima/positive_moai_pen/positive_moai_pen_4.png',
      'images/kurima/positive_moai_pen/positive_sub_01.png',
    ],
    name:  'ポジティブモアイ\nペン立て ハチマキSP',
    desc:  '見ているだけで力が湧いてくる。ガンバレ..!!!'
  },
  {
    image: 'images/kurima/tegotae_moai_pen.jpg',
    images: [
      'images/kurima/tegotae_moai_pen.jpg',
      'images/kurima/tegotae_moai_pen/tegotae_01.png',
      'images/kurima/tegotae_moai_pen/tegotae_02.png',
    ],
    name:  '手応えを掴んだ\nモアイペン立て',
    desc:  '何を掴んだのかはわからない。いける..!!!'
  },
  {
    image: 'images/kurima/osuwari_moai_pen.jpg',
    name:  'おすわり\nモアイペン立て',
    desc:  'ちょこんとあなたの隣で、あなたの行くすえを見守ります。'
  },
  {
    image: 'images/kurima/headphone_moai_vase.jpg',
    name:  'ヘッドホン\nモアイ一輪挿し',
    desc:  'ヘッドホンをつけたモアイが一輪挿しに。インテリアにぴったり。'
  },
  {
    image: 'images/kurima/moai_incense.jpg',
    images: [
      'images/kurima/moai_incense.jpg',
      'images/kurima/moai_incense/detail_01.jpg',
      'images/kurima/moai_incense/detail_02.jpg',
    ],
    name:  'モアイお香立て\n「半グレリーゼント番長」',
    desc:  'タバコのようにお香を嚙む。世の不条理にグレたリーゼント番長。'
  },
  {
    image: 'images/kurima/kangaeru_moai.jpg',
    images: [
      'images/kurima/kangaeru_moai.jpg',
      'images/kurima/kangaeru_moai/kangaeru_01.jpg',
    ],
    name:  '考えるモアイ',
    desc:  '植物に相性ピッタリ。モアイなりにあなたのそばで一緒に考えてくれます。'
  },
  {
    image: 'images/kurima/naisho_moai.jpg',
    images: [
      'images/kurima/naisho_moai.jpg',
      'images/kurima/naisho_moai/naisho_01.jpg',
      'images/kurima/naisho_moai/naisho_02.jpg',
      'images/kurima/naisho_moai/naisho_03.jpg',
      'images/kurima/naisho_moai/naisho_05.jpg',
      'images/kurima/naisho_moai/naisho_moai_6.png',
    ],
    name:  '内省するモアイ',
    desc:  'モアイなりにあなたのそばで常に内省します。'
  },
  {
    image: 'images/kurima/tasogare_moai.jpg',
    images: [
      'images/kurima/tasogare_moai.jpg',
      'images/kurima/tasogare_moai/detail_01.jpg',
      'images/kurima/tasogare_moai/detail_02.jpg',
      'images/kurima/tasogare_moai/detail_03.jpg',
      'images/kurima/tasogare_moai/detail_04.jpg',
      'images/kurima/tasogare_moai/detail_05.jpg',
      'images/kurima/tasogare_moai/detail_06.jpg',
      'images/kurima/tasogare_moai/detail_07.jpg',
      'images/kurima/tasogare_moai/detail_08.jpg',
      'images/kurima/tasogare_moai/detail_09.jpg',
    ],
    name:  '黄昏れモアイ',
    desc:  '仕事前日の憂鬱さを再現。モアイなりにあなたのそばで一緒に黄昏れてくれます。'
  },
  {
    image: 'images/kurima/mob_moai_robo.jpg',
    images: [
      'images/kurima/mob_moai_robo.jpg',
      'images/kurima/mob_moai_robo.png',
      'images/kurima/mob_moai_robo/main.jpg',
      'images/kurima/mob_moai_robo/mobmoai_01.png',
      'images/kurima/mob_moai_robo/mobmoai_04.png',
      'images/kurima/mob_moai_robo/mobmoai_05.png',
      'images/kurima/mob_moai_robo/mobmoai_06.png',
      'images/kurima/mob_moai_robo/mobmoai_07.png',
      'images/kurima/mob_moai_robo/mobmoai_08.png',
    ],
    name:  'モブモアイロボ',
    desc:  'スタジオ背景で撮影された、スタイリッシュなモアイロボのポートレートシリーズ。'
  },
  {
    image: 'images/kurima/mini_osuwari_keychain.jpg',
    images: [
      'images/kurima/mini_osuwari_keychain.jpg',
      'images/kurima/mini_osuwari_keychain/1_studio.png',
      'images/kurima/mini_osuwari_keychain/2_studio.png',
      'images/kurima/mini_osuwari_keychain/3_studio.png',
      'images/kurima/mini_osuwari_keychain/4_studio.png',
      'images/kurima/mini_osuwari_keychain/5_studio.png',
      'images/kurima/mini_osuwari_keychain/IMG_9406_studio.png',
      'images/kurima/mini_osuwari_keychain/IMG_9407_studio.png',
      'images/kurima/mini_osuwari_keychain/IMG_9411_studio.png',
    ],
    name:  'ミニおすわりモアイの\nキーホルダー',
    desc:  'ちょこんとお座りするミニモアイのキーホルダー。どこへでも一緒に連れて行けます。'
  },
  {
    id: 'moai_lure_stand',
    image: 'images/kurima/machoi_moai_lure_stand.jpg',
    images: [
      'images/kurima/machoi_moai_lure_stand.jpg',
      'images/kurima/machoi_moai_lure_stand/IMG_0841_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0843_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0844_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0845_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0846_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0851_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0852_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0853_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0858_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_0861_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_08248_studio.png',
      'images/kurima/machoi_moai_lure_stand/IMG_08245558_studio.png',
    ],
    name:  'まちょいモアイルアースタンド',
    desc:  'モアイがあなたの大切なルアー（釣具）をがっちりホールドする、釣り人必見の専用ディスプレイスタンド。お気に入りのルアーをおしゃれにディスプレイして、次の釣行へのモチベーションを高めましょう！'
  },
  {
    id: 'yatta_moai',
    image: 'images/kurima/yatta_moai.jpg',
    images: [
      'images/kurima/yatta_moai.jpg',
      'images/kurima/yatta_moai/IMG_1070_studio.png',
      'images/kurima/yatta_moai/IMG_1071_studio.png',
      'images/kurima/yatta_moai/IMG_1072_studio.png',
      'images/kurima/yatta_moai/IMG_1083_studio.png',
      'images/kurima/yatta_moai/okIMG_1073_studio.png',
    ],
    name:  'やったー\nモアイペン立て',
    desc:  '表情は変わらない。でも、うれしい。両手を広げて全身で喜びを表現するモアイのペン立て。デスクを明るく彩ります。'
  },
  {
    id: 'doyagao_moai',
    image: 'images/kurima/doyagao_moai.jpg',
    images: [
      'images/kurima/doyagao_moai.jpg',
      'images/kurima/doyagao_moai/IMG_1075_studio.png',
      'images/kurima/doyagao_moai/IMG_1076_studio.png',
      'images/kurima/doyagao_moai/IMG_1078_studio.png',
      'images/kurima/doyagao_moai/IMG_1079_studio.png',
      'images/kurima/doyagao_moai/IMG_1080_studio.png',
      'images/kurima/doyagao_moai/IMG_1081_studio.png',
    ],
    name:  'どやがお\nモアイペン立て',
    desc:  'ちょっとジムリーダーっぽい、腕組みをしてドヤ顔を決めるモアイのペン立て。自信に満ち溢れた佇まいでペンをしっかりホールドします。'
  },
  {
    id: 'red_moairobo',
    image: 'images/kurima/red_moairobo.jpg',
    images: [
      'images/kurima/red_moairobo.jpg',
      'images/kurima/red_moairobo/IMG_1065_studio.png',
      'images/kurima/red_moairobo/IMG_1066_studio.png',
      'images/kurima/red_moairobo/IMG_1067_studio_blue.png',
      'images/kurima/red_moairobo/IMG_1069_studio.png',
    ],
    name:  'MOAI ROBO MARK 2\nRed prototype',
    desc:  'ヨーグルト大好きなモアイロボ MARK 2のレッドカラー試作機（プロトタイプ）。軽井沢で満喫中の作者から強奪した言われる特別な仕様です。組み立て式フィギュア。'
  },
  {
    id: 'moairobo_friendship_set',
    image: 'images/kurima/moairobo_friendship_set.jpg',
    images: [
      'images/kurima/moairobo_friendship_set.jpg',
      'images/kurima/moairobo_friendship_set/IMG_1089_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1092_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1094_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1096_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1097_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1098_studio.png',
      'images/kurima/moairobo_friendship_set/IMG_1099_studio.png',
    ],
    name:  'MOAI ROBO\n初号機 & MARK2\n友情セット',
    desc:  '初号機とMARK2が並んでヨーグルトで乾杯！2体組み立て式フィギュアのセット。酒よりヨーグルト好きなモアイロボたちの友情を感じてください。'
  },
];

const EVENTS = {
  osakahmj20261212: {
    label: '大阪HMJ 12月',
    fullName: "HandMade In Japan Fes' 大阪",
    isMarche: true,
    defaultStatus: 'public',
    date: '2026-12-12',
    location: 'インテックス大阪 E-94',
    products: [
      ...MASTER_PRODUCTS
    ]
  },
  sapporo2026: {
    label: 'モノヴィレ',
    fullName: 'サッポロ モノ ヴィレッジ 2026 秋',
    isMarche: true,
    defaultStatus: 'hidden',
    date: '2026-11-22',
    location: '大和ハウス プレミストドーム J-540',
    products: [
      ...MASTER_PRODUCTS
    ]
  },
  designfesta64: {
    label: 'デザフェス64',
    fullName: 'デザインフェスタvol.64',
    isMarche: true,
    defaultStatus: 'hidden',
    date: '2026-11-14',
    location: '東京ビッグサイト 西4F 暗いブース K-271',
    products: [
      ...MASTER_PRODUCTS
    ]
  },
  designfesta: {
    label: 'デザインフェスタ',
    fullName: 'デザインフェスタvol.63',
    isMarche: true,
    defaultStatus: 'hidden',
    products: [
      ...MASTER_PRODUCTS
    ]
  },
  kurima: {
    label: '名古屋クリマ',
    isMarche: true,
    defaultStatus: 'hidden',
    products: []
  },
  history: {
    label: '歴代図鑑',
    isMarche: false,
    heroHtml: `
      <div class="history-epic-story">
        <div class="epic-title">起源 - ORIGIN -</div>
        <img src="images/history/founder.jpg" class="epic-portrait" alt="創業者 モアたろう">
        <div class="epic-text">
          創業者 モアたろうの手により、<br>
          2022年1月1日、金沢にて Kanazawa Moataro は創業された。<br><br>
          雪がちらつくその頃、作者はやるせない葛藤の日々を送る中、<br>
          なぜかモアイにすがるしかなく、<br>
          その末に、3Dプリンターとセメントを組み合わせ、<br>
          初作品となる「モアイお香立て」の開発に成功した。<br><br>
          モアイなんて売れるはずがないという周囲の声にも屈せず、<br>
          2022年2月19日、京都にて販売を開始した。
        </div>
        <div class="epic-footer">※歴代図鑑のコーナーは、過去の作品を随時追加し更新していく予定です！<br>準備中のためもう少々お待ちください。</div>
      </div>
    `,
    products: [
      {
        id: 'first_sold_work',
        image: 'images/history/first_sold_work.jpg',
        name:  'モアイお香たて長男「RYO」',
        desc:  '記念すべき、初めて世に販売した作品です。'
      }
    ]
  },
  moairoom: {
    label: '🗿 モアイの部屋',
    isMarche: false,
    products: [],
    defaultStatus: 'hidden'
  }
};

// デフォルトで最初に選択されるイベント（HandMade In Japan Fes' 大阪）
const DEFAULT_EVENT = 'osakahmj20261212';

// 全ての作品に自動でidを付与（画像パスから生成）
function assignIds(list) {
  list.forEach(p => {
    if (!p.id && p.image) {
      p.id = p.image.split('/').pop().split('.')[0];
    }
  });
}

assignIds(MASTER_PRODUCTS);
Object.keys(EVENTS).forEach(evKey => {
  assignIds(EVENTS[evKey].products);
});

// Firestoreのevent_configと既存EVENTSをマージして全イベント一覧を返すヘルパー
window.getAllEvents = function(configData) {
  const merged = { ...EVENTS };
  if (configData) {
    Object.entries(configData).forEach(([key, config]) => {
      if (config.label) {
        const existingProducts = merged[key]?.products;
        const fallbackProducts = (merged[key]?.isMarche !== false && config.isMarche !== false) ? [...MASTER_PRODUCTS] : [];
        merged[key] = {
          ...merged[key],
          label: config.label,
          fullName: config.fullName || config.label,
          isMarche: config.isMarche !== undefined ? config.isMarche : (merged[key]?.isMarche !== undefined ? merged[key].isMarche : true),
          date: config.date || null,
          location: config.location || null,
          products: (existingProducts && existingProducts.length > 0) ? existingProducts : fallbackProducts
        };
      }
    });
  }
  return merged;
};

// 確実な画像表示を保証するフォールバックマップ
window.resolveFallbackImage = function(id) {
  const fallbacks = {
    'moai_highleg': 'images/kurima/moai_highleg/studio/ハイレグモアイ_master.png',
    'moai_loscut': 'images/kurima/moai_loscut/studio/含み損モアイ_master.png',
    'macho_moai_pen': 'images/kurima/macho_moai_pen/studio/まっちょモアイペン立て_master.png',
    'tegotae_moai_pen': 'images/kurima/tegotae_moai_pen.jpg',
    'moai_lure_stand': 'images/kurima/machoi_moai_lure_stand.jpg',
    'mini_osuwari_keychain': 'images/kurima/mini_osuwari_keychain.jpg',
    'dev_1777653497790': 'images/kurima/mini_osuwari_keychain.jpg',
    'moai_robo_mk2_blue': 'images/kurima/moai_robo_mk2_blue.png',
    'moai_robo_mk2_pink': 'images/kurima/moai_robo_mk2_pink.png',
    'moai_robo_stand': 'images/kurima/moai_robo_mk2_gold/moai_robo_stand.png',
    'osuwari_moai_pen': 'images/kurima/osuwari_moai_pen.jpg'
  };
  return fallbacks[id] || (typeof window !== 'undefined' && window.NO_IMAGE_PLACEHOLDER) || 'images/kurima/osuwari_moai_pen.jpg';
};

// ====================================================================
// ☁️ クラウド即時画像ストア (cloudimg://<docId>) 共通解決レイヤー
//    Firestore 1MB制限を回避するため、手動アップロード画像は個別の
//    settings/work_img_* ドキュメントへ保存し、works_master / custom_products
//    には短い参照トークン (cloudimg://work_img_...) のみを保持する。
// ====================================================================
window.MOAI_CLOUD_IMAGE_MAP = window.MOAI_CLOUD_IMAGE_MAP || {};
window.MOAI_CLOUD_IMAGE_META = window.MOAI_CLOUD_IMAGE_META || {};
window.MOAI_TEMP_FILE_LABELS = window.MOAI_TEMP_FILE_LABELS || new Map();
window.CLOUD_IMAGE_LOADING_SVG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300"><rect width="300" height="300" fill="#141824"/><text x="150" y="148" fill="#00d2ff" font-family="sans-serif" font-size="14" text-anchor="middle">☁️ 画像読み込み中...</text></svg>'
);

window.isCloudImageRef = function(url) {
  return typeof url === 'string' && url.startsWith('cloudimg://');
};

window.getCloudImageDocId = function(url) {
  return window.isCloudImageRef(url) ? url.slice('cloudimg://'.length).trim() : '';
};

window.resolveImageSrc = function(url) {
  if (!url || typeof url !== 'string') return url;
  if (url.startsWith('cloudimg://')) {
    const docId = url.slice('cloudimg://'.length).trim();
    if (window.MOAI_CLOUD_IMAGE_MAP && window.MOAI_CLOUD_IMAGE_MAP[docId]) {
      return window.MOAI_CLOUD_IMAGE_MAP[docId];
    }
    return window.CLOUD_IMAGE_LOADING_SVG;
  }
  return url;
};

window.getImageDisplayLabel = function(url) {
  if (!url || typeof url !== 'string') return '未選択';
  if (url.startsWith('cloudimg://')) {
    const docId = url.slice('cloudimg://'.length).trim();
    const meta = window.MOAI_CLOUD_IMAGE_META && window.MOAI_CLOUD_IMAGE_META[docId];
    if (meta && meta.name) return '☁️ ' + meta.name;
    return '☁️ クラウド画像 (' + docId.slice(-8) + ')';
  }
  if (url.startsWith('data:')) {
    const meta = window.MOAI_TEMP_FILE_LABELS && window.MOAI_TEMP_FILE_LABELS.get(url);
    return meta ? ('✨ ' + meta) : '✨ 新規アップロード画像';
  }
  return url.split('/').pop();
};

window.collectCloudImageDocIds = function(worksMaster, customProducts) {
  const ids = new Set();
  const scanVal = (val) => {
    if (!val) return;
    if (typeof val === 'string') {
      if (val.startsWith('cloudimg://')) {
        const docId = val.slice('cloudimg://'.length).trim();
        if (docId) ids.add(docId);
      }
    } else if (Array.isArray(val)) {
      val.forEach(scanVal);
    }
  };
  const scanMap = (m) => {
    if (!m || typeof m !== 'object') return;
    Object.values(m).forEach(item => {
      if (!item || typeof item !== 'object') return;
      scanVal(item.image);
      scanVal(item.images);
      scanVal(item.catalogGroupImage);
      scanVal(item.catalogGroupImages);
      scanVal(item.uploadedImages);
      if (Array.isArray(item.imageBackups)) {
        item.imageBackups.forEach(b => {
          if (b && typeof b === 'object') {
            scanVal(b.image);
            scanVal(b.images);
          }
        });
      }
      if (Array.isArray(item.variants)) {
        item.variants.forEach(v => {
          if (v && typeof v === 'object') {
            scanVal(v.image);
            scanVal(v.images);
          }
        });
      }
    });
  };
  scanMap(worksMaster);
  scanMap(customProducts);
  return Array.from(ids);
};

// Firestoreのcustom_productsをマージして全作品マスターリストを返すヘルパー
window.getFullMasterProducts = function(customProductsData) {
  // MASTER_PRODUCTSのコピーを作成し、先にIDを確定させる
  const list = MASTER_PRODUCTS.map((m, i) => {
    const item = { ...m };
    if (!item.id) {
      item.id = item.image ? item.image.split('/').pop().split('.')[0] : "item_" + i;
    }
    return item;
  });
  
  const cpMap = customProductsData || (typeof window !== 'undefined' ? window.customProductsData : null);
  if (cpMap) {
    Object.keys(cpMap).forEach(key => {
      // 不正なメタデータキー（ドット付きなど）やオブジェクトでないものは除外
      if (key.includes('.') || key === 'moai_losscut' || key === 'moai_losscut_RAW_20261105_201128_001' || !cpMap[key] || typeof cpMap[key] !== 'object') return;
      const p = cpMap[key];
      const normalize = (s) => s ? s.replace(/\s+/g, '').replace(/\n/g, '') : '';
      const masterItem = list.find(m => {
        const idMatches = (p.productId && m.id === p.productId) || (m.id === key);
        const nameMatches = (normalize(m.name) === normalize(p.name)) || 
                            (m.id === 'moai_lure_stand' && normalize(p.name) === 'モアイルアースタンド');
        return idMatches || nameMatches;
      });
      
      if (masterItem) {
        masterItem.id = key;
        if (p.name) masterItem.name = p.name;
        if (p.desc) masterItem.desc = p.desc;
        // POSやOMOAIで手動設定・差し替え・削除された画像構成をそのまま反映
        if (p.imageConfigured || typeof p.image === 'string') {
          if (p.image || p.imageConfigured) {
            masterItem.image = p.image || null;
          }
        }
        if (p.imageConfigured && Array.isArray(p.images)) {
          masterItem.images = [masterItem.image, ...p.images.filter(u => u && u !== masterItem.image)].filter(Boolean);
        } else if (Array.isArray(p.images) && p.images.length > 0) {
          masterItem.images = [masterItem.image, ...p.images.filter(u => u && u !== masterItem.image)].filter(Boolean);
        } else if (p.image && Array.isArray(masterItem.images)) {
          masterItem.images = [p.image, ...masterItem.images.filter(u => u && u !== p.image)].filter(Boolean);
        }
        if (p.optimizedCover) masterItem.optimizedCover = p.optimizedCover;
        if (p.optimizedImages) masterItem.optimizedImages = p.optimizedImages;
        if (p.isDev !== undefined) masterItem.isDev = p.isDev;
        if (p.isTempImage !== undefined) masterItem.isTempImage = p.isTempImage;
      } else {
        list.push({
          id: key,
          name: p.name,
          desc: p.desc || '鋭意制作中...！',
          image: p.image || p.optimizedCover || null,
          images: p.images || (p.image ? [p.image] : []),
          optimizedCover: p.optimizedCover || null,
          optimizedImages: p.optimizedImages || [],
          status: p.status !== undefined ? p.status : 0,
          isDev: p.isDev !== undefined ? p.isDev : true,
          isTempImage: p.isTempImage !== undefined ? p.isTempImage : true
        });
      }
    });
  }

  // Firestoreの個別作品名マスター・works_masterで最新名＆手動設定画像を優先反映（削除された画像が復活しないよう厳密反映）
  const namesMap = (typeof window !== 'undefined' && window.productNamesData) || {};
  const wmMap = (typeof window !== 'undefined' && window.worksMasterData) || {};
  list.forEach(item => {
    const wData = wmMap[item.id];
    if (namesMap[item.id]) {
      item.name = namesMap[item.id];
    } else if (wData?.name) {
      item.name = wData.name;
    }
    const baseImages = Array.isArray(item.images) && item.images.length > 0 ? item.images : (item.image ? [item.image] : []);
    if (wData?.imageConfigured && Array.isArray(wData?.images) && wData.images.length > 0) {
      // ユーザーがお品書き画像管理で明示的にサブ画像を設定した場合：ユーザーの選択のみを厳格に反映
      const targetCover = wData.image || item.image;
      item.image = targetCover;
      item.images = [targetCover, ...wData.images.filter(u => u && u !== targetCover)].filter(Boolean);
    } else if (wData?.imageConfigured) {
      // ユーザーが明示設定したがサブ画像はなし（1枚のみ）の場合
      const targetCover = wData.image || item.image;
      item.image = targetCover;
      item.images = targetCover ? [targetCover] : [];
    } else {
      // デフォルト状態（未設定）：フォルダ内のstudio画像を勝手にサブ画像として丸ごと公開しない！
      const targetCover = (wData?.image) ? wData.image : item.image;
      item.image = targetCover;
      const cleanBase = baseImages.filter(u => {
        if (typeof u === 'string' && (u.includes('/studio/') || u.includes('_raw') || u.includes('/raw/'))) return false;
        return true;
      });
      item.images = cleanBase.length > 0 ? cleanBase : (targetCover ? [targetCover] : []);
    }
    if (wData?.optimizedCover) {
      item.optimizedCover = wData.optimizedCover;
    }
    // 元の参照トークン (cloudimg:// 等) を保持しつつ、表示用URLを解決
    item.rawImage = item.image;
    item.rawImages = Array.isArray(item.images) ? [...item.images] : [];
    if (item.image) item.image = window.resolveImageSrc(item.image);
    if (Array.isArray(item.images)) {
      item.images = item.images.map(u => window.resolveImageSrc(u)).filter(Boolean);
    }
    if (item.optimizedCover) {
      item.optimizedCover = window.resolveImageSrc(item.optimizedCover);
    }
  });

  return list;
};

// デフォルトバリエーション設定マップ（Firestore読込前・破損時の自動復元フォールバック用）
window.DEFAULT_PRODUCT_VARIANTS_MAP = {
  osuwari_moai_pen: {
    variants: [
      { skuId: 'osuwari_moai_pen__base', name: '無印（通常版）', isBase: true, active: true, sortOrder: 0 },
      { skuId: 'osuwari_moai_pen__var_mvmdzljg_a4s0', name: 'U字タンクトップ・白', isBase: false, active: true, priceOverride: 2000, sortOrder: 1 },
      { skuId: 'osuwari_moai_pen__var_mvmdzljg_n2m1', name: 'U字タンクトップ・黒', isBase: false, active: true, priceOverride: 2000, sortOrder: 2 },
      { skuId: 'osuwari_moai_pen__var_mvmdzqrl_4zv0', name: 'V字タンクトップ・白', isBase: false, active: true, priceOverride: 2000, sortOrder: 3 },
      { skuId: 'osuwari_moai_pen__var_mvmdzqrl_ela1', name: 'V字タンクトップ・黒', isBase: false, active: true, priceOverride: 2000, sortOrder: 4 },
      { skuId: 'osuwari_moai_pen__var_mvmdzvn0_ke00', name: 'V字袖付き・白', isBase: false, active: true, priceOverride: 2000, sortOrder: 5 },
      { skuId: 'osuwari_moai_pen__var_mvmdzvn0_o881', name: 'V字袖付き・黒', isBase: false, active: true, priceOverride: 2000, sortOrder: 6 },
      { skuId: 'osuwari_moai_pen__var_mvmdzxjm_tby0', name: '長袖ヒートテック風', isBase: false, active: true, priceOverride: 2000, statusNote: '検討中', sortOrder: 7 }
    ],
    catalogDisplayMode: 'split_group',
    catalogGroupTitle: '肌着おすわり\nモアイペン立て',
    catalogGroupDesc: 'タンクトップやVネック・袖付きなど、いろんな肌着を着こなすおすわりモアイペン立てシリーズ。\n詳細画面で各肌着バリエーションの写真や在庫状況をご確認いただけます。',
    catalogGroupImage: 'images/kurima/hadagi_osuwari_moai_pen/studio/tanktop_pair_pen.jpg',
    catalogGroupImages: [
      'images/kurima/hadagi_osuwari_moai_pen/studio/tanktop_pair_pen.jpg',
      'images/kurima/hadagi_osuwari_moai_pen/studio/tanktop_cover.jpg'
    ],
    badgeLabel: '👕 肌着'
  },
  glasses_stand: {
    variants: [
      { skuId: 'glasses_stand__base', name: '無印（通常版）', isBase: true, active: true, sortOrder: 0 },
      { skuId: 'glasses_stand__var_mvme1mf0_oay0', name: 'U字タンクトップ・白', isBase: false, active: true, priceOverride: 2700, image: 'images/kurima/glasses_stand/studio/Moataro.jpg', sortOrder: 1 },
      { skuId: 'glasses_stand__var_mvme1mf0_gck1', name: 'U字タンクトップ・黒', isBase: false, active: true, priceOverride: 2700, image: 'images/kurima/glasses_stand/studio/Moataro.jpg', sortOrder: 2 }
    ],
    catalogDisplayMode: 'split_group',
    catalogGroupTitle: 'タンクトップ まちょい\nモアイメガネスタンド',
    catalogGroupDesc: 'ジムによくいる屈強なマッチョたち。君のメガネを24時間ガッチリ支えます。',
    catalogGroupImage: 'images/kurima/glasses_stand/studio/Moataro.jpg',
    catalogGroupImages: ['images/kurima/glasses_stand/studio/Moataro.jpg'],
    badgeLabel: '💪 タンクトップ'
  },
  doyagao_moai: {
    variants: [
      { skuId: 'doyagao_moai__base', name: '無印（通常版）', isBase: true, active: true, sortOrder: 0 },
      { skuId: 'doyagao_moai__var_mvmh3leo_8x80', name: 'どや顔ももひき', isBase: false, active: true, priceOverride: 2000, image: 'images/kurima/doyagao_moai/studio/momohiki_doyagao.jpg', sortOrder: 1 }
    ],
    catalogDisplayMode: 'split_group',
    catalogGroupTitle: 'ももひき どやがお\nモアイペン立て',
    catalogGroupDesc: '自信満々のどや顔でペンを支えるモアイペン立て。ももひきを履いた特別バージョンです。',
    catalogGroupImage: 'images/kurima/doyagao_moai/studio/momohiki_doyagao.jpg',
    catalogGroupImages: ['images/kurima/doyagao_moai/studio/momohiki_doyagao.jpg'],
    badgeLabel: '🩲 ももひき'
  }
};
const DEFAULT_OSUWARI_VARIANTS = window.DEFAULT_PRODUCT_VARIANTS_MAP.osuwari_moai_pen.variants;

// お品書き（catalog.html）向けに、POSのworks_masterバリエーション設定を展開して表示用リストを返すヘルパー
window.expandProductsForCatalog = function(baseProducts, worksMasterData, hiddenProductsData, isPreviewMode, eventVariantMap = null) {
  const wmMap = worksMasterData || window.worksMasterData || {};
  const hiddenMap = hiddenProductsData || window.hiddenProductsData || {};
  const evVarMap = eventVariantMap || null;
  const expanded = [];

  (baseProducts || []).forEach(orig => {
    if (!orig) return;
    const isParentHidden = Boolean(hiddenMap[orig.id]);
    if (!isPreviewMode && isParentHidden) return;
    const p = { ...orig };
    if (isParentHidden) p._isCatalogHidden = true;
    const wData = wmMap[p.id] || {};

    // works_master側の明示的な画像設定（imageConfigured）があれば反映。それ以外はorig.image（正規マスター画像）を最優先で維持！
    const targetCover = (wData.imageConfigured && wData.image) ? wData.image : (p.image || wData.image || null);
    p.image = targetCover;

    // サブ画像設定：ユーザーがPOSで明示設定した場合はその選択を厳密に反映。未設定（デフォルト）時はフォルダ丸ごと公開を厳格防止！
    const baseSubs = Array.isArray(orig.images) && orig.images.length > 0 ? orig.images : (orig.image ? [orig.image] : []);
    if (wData.imageConfigured && Array.isArray(wData.images) && wData.images.length > 0) {
      p.images = [targetCover, ...wData.images.filter(u => u && u !== targetCover)].filter(Boolean);
    } else if (wData.imageConfigured) {
      p.images = targetCover ? [targetCover] : [];
    } else {
      const cleanBase = baseSubs.filter(u => {
        if (typeof u === 'string' && (u.includes('/studio/') || u.includes('_raw') || u.includes('/raw/'))) return false;
        return true;
      });
      p.images = cleanBase.length > 0 ? cleanBase : (targetCover ? [targetCover] : []);
    }
    p.imagePosition = wData.imagePosition || p.imagePosition || "center center";
    p.imageFit = wData.imageFit || p.imageFit || "cover";
    if (wData.optimizedCover) p.optimizedCover = wData.optimizedCover;

    const defCfg = (typeof window !== 'undefined' && window.DEFAULT_PRODUCT_VARIANTS_MAP) ? window.DEFAULT_PRODUCT_VARIANTS_MAP[p.id] : null;
    const rawVars = (Array.isArray(wData.variants) && wData.variants.length > 0)
      ? wData.variants
      : (defCfg ? defCfg.variants : (p.id === 'osuwari_moai_pen' ? DEFAULT_OSUWARI_VARIANTS : []));

    const allActiveVars = [...rawVars]
      .filter(v => v && v.active !== false)
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

    // イベント別バリエーション選択（event_variants）が設定されている場合は絞り込む
    const allowedSkuIds = (evVarMap && Array.isArray(evVarMap[p.id])) ? evVarMap[p.id] : null;
    const eventSelectedVars = allowedSkuIds
      ? allActiveVars.filter(v => allowedSkuIds.includes(v.skuId))
      : allActiveVars;
    const isEventVarFiltered = Boolean(allowedSkuIds && allActiveVars.length > 0 && eventSelectedVars.length < allActiveVars.length);

    // お品書き個別非公開（SKU単位の非表示）を適用（プレビューモード時はフラグ付きで表示）
    const activeVars = isPreviewMode
      ? eventSelectedVars.map(v => hiddenMap[v.skuId] ? { ...v, _isCatalogHidden: true } : v)
      : eventSelectedVars.filter(v => !hiddenMap[v.skuId]);
    const isCatalogSkuFiltered = !isPreviewMode && activeVars.length < eventSelectedVars.length;

    const baseVar = activeVars.find(v => v.isBase) || null;
    const nonBaseVars = activeVars.filter(v => !v.isBase);
    const displayMode = wData.catalogDisplayMode || (defCfg ? defCfg.catalogDisplayMode : (p.id === 'osuwari_moai_pen' ? 'split_group' : 'integrated'));

    if (displayMode === 'split_group' && nonBaseVars.length > 0) {
      const groupId = `${p.id}__variant_group`;
      const groupTitle = wData.catalogGroupTitle || (defCfg ? defCfg.catalogGroupTitle : (p.id === 'osuwari_moai_pen' ? '肌着おすわり\nモアイペン立て' : `${p.name}\nバリエーション`));
      const groupDesc = wData.catalogGroupDesc || (defCfg ? defCfg.catalogGroupDesc : (p.id === 'osuwari_moai_pen'
        ? 'タンクトップやVネック・袖付きなど、いろんな肌着を着こなすおすわりモアイペン立てシリーズ。\n詳細画面で各肌着バリエーションの写真や在庫状況をご確認いただけます。'
        : (p.desc || '')));

      // 1. 通常版（無印）カード（イベント選択・お品書き非公開で通常版が除外されていない場合のみ表示）
      if ((!isEventVarFiltered && !isCatalogSkuFiltered) || baseVar) {
        p.baseSkuId = baseVar ? baseVar.skuId : `${p.id}__base`;
        if (isPreviewMode && (isParentHidden || hiddenMap[p.baseSkuId])) p._isCatalogHidden = true;
        p.linkedVariantGroupId = groupId;
        p.linkedVariantGroupTitle = groupTitle.replace(/\n/g, ' ');
        p.linkedVariantCount = nonBaseVars.length;
        expanded.push(p);
      }

      // 2. バリエーション代表枠カード（例：肌着おすわりモアイペン立て）
      if (isPreviewMode || !hiddenMap[groupId]) {
        const varImages = [];
        const addImg = (u) => { if (u && typeof u === 'string' && !varImages.includes(u)) varImages.push(u); };
        const hasExplicitGroupImgs = 'catalogGroupImage' in wData || Array.isArray(wData.catalogGroupImages);
        if (hasExplicitGroupImgs) {
          if (wData.catalogGroupImage) addImg(wData.catalogGroupImage);
          if (Array.isArray(wData.catalogGroupImages)) wData.catalogGroupImages.forEach(addImg);
        } else if (defCfg && (defCfg.catalogGroupImage || Array.isArray(defCfg.catalogGroupImages))) {
          if (defCfg.catalogGroupImage) addImg(defCfg.catalogGroupImage);
          if (Array.isArray(defCfg.catalogGroupImages)) defCfg.catalogGroupImages.forEach(addImg);
        } else {
          if (typeof window !== 'undefined' && window.WORK_FOLDER_ASSETS) {
            const folderKey = p.id === 'osuwari_moai_pen' ? 'hadagi_osuwari_moai_pen' : `${p.id}_variants`;
            const fAssets = window.WORK_FOLDER_ASSETS[folderKey];
            if (fAssets && Array.isArray(fAssets.studio)) {
              fAssets.studio.forEach(addImg);
            }
          }
          nonBaseVars.forEach(v => {
            if (v.image) addImg(v.image);
            if (Array.isArray(v.images)) v.images.forEach(addImg);
          });
          if (varImages.length === 0) {
            if (p.image) addImg(p.image);
            if (Array.isArray(p.images)) p.images.forEach(addImg);
          }
        }

        expanded.push({
          id: groupId,
          parentProductId: p.id,
          isVariantGroupCard: true,
          _isCatalogHidden: Boolean(isParentHidden || hiddenMap[groupId]),
          linkedBaseProductId: p.id,
          linkedBaseProductTitle: (p.name || '').replace(/\n/g, ' '),
          name: groupTitle,
          desc: groupDesc,
          image: varImages[0] || (defCfg && defCfg.catalogGroupImage) || p.image || p.optimizedCover || null,
          imagePosition: wData.catalogGroupImagePosition || "center center",
          imageFit: wData.catalogGroupImageFit || "cover",
          catalogGroupImage: varImages[0] || (defCfg && defCfg.catalogGroupImage) || wData.catalogGroupImage || null,
          images: varImages.length > 0 ? varImages : (p.images || []),
          catalogVariants: nonBaseVars,
          variantBadgeLabel: defCfg ? `${defCfg.badgeLabel} 全${nonBaseVars.length}種` : (p.id === 'osuwari_moai_pen' ? `👕 肌着 全${nonBaseVars.length}種` : `🎨 全${nonBaseVars.length}種`),
          variantSummaryText: nonBaseVars.slice(0, 3).map(v => v.name).join(' / ') + (nonBaseVars.length > 3 ? ' 他' : '')
        });
      }
    } else if (displayMode === 'individual_cards' && nonBaseVars.length > 0) {
      // 各バリエーション単独カード表示モード（通常版＋各バリエーションを独立カードとして一覧に並べる）
      if ((!isEventVarFiltered && !isCatalogSkuFiltered) || baseVar) {
        p.baseSkuId = baseVar ? baseVar.skuId : `${p.id}__base`;
        if (isPreviewMode && (isParentHidden || hiddenMap[p.baseSkuId])) p._isCatalogHidden = true;
        expanded.push(p);
      }
      nonBaseVars.forEach(v => {
        if (!isPreviewMode && hiddenMap[v.skuId]) return;
        const vImgs = (Array.isArray(v.images) && v.images.length > 0)
          ? v.images
          : (v.image ? [v.image] : (wData.catalogGroupImage ? [wData.catalogGroupImage] : (p.images || [])));
        expanded.push({
          ...p,
          id: v.skuId,
          baseSkuId: v.skuId,
          parentProductId: p.id,
          isStandaloneVariantCard: true,
          _isCatalogHidden: Boolean(isParentHidden || hiddenMap[v.skuId]),
          name: `${(p.name || '').replace(/\n/g, ' ')}\n(${v.name})`,
          image: v.image || wData.catalogGroupImage || p.image,
          images: vImgs,
          variantBadgeLabel: `🎨 ${v.name}`
        });
      });
    } else if (displayMode === 'base_only') {
      // 通常版のみお品書きに表示（バリエーションはPOS管理のみ）
      if (baseVar) p.baseSkuId = baseVar.skuId;
      if (isCatalogSkuFiltered && !baseVar && eventSelectedVars.some(v => v.isBase)) return;
      expanded.push(p);
    } else if (activeVars.length > 1) {
      // 1枠統合モード（親カード内で通常版＋各バリエーションを切替）
      p.parentProductId = p.id;
      p.isVariantGroupCard = false;
      p.catalogVariants = activeVars;
      p.variantBadgeLabel = `🎨 全${activeVars.length}種`;
      p.variantSummaryText = activeVars.filter(v => !v.isBase).slice(0, 3).map(v => v.name).join(' / ');
      p.catalogGroupImage = wData.catalogGroupImage || null;
      const mergedImgs = Array.isArray(p.images) ? [...p.images] : (p.image ? [p.image] : []);
      if (wData.catalogGroupImage && !mergedImgs.includes(wData.catalogGroupImage)) mergedImgs.push(wData.catalogGroupImage);
      activeVars.forEach(v => {
        if (v.image && !mergedImgs.includes(v.image)) mergedImgs.push(v.image);
      });
      if (mergedImgs.length > 1) p.images = mergedImgs;
      expanded.push(p);
    } else if (isCatalogSkuFiltered && eventSelectedVars.length > 0 && activeVars.length === 0) {
      // すべてのバリエーションがお品書き非公開に設定されている場合は非表示
      return;
    } else {
      expanded.push(p);
    }
  });

  const resolveUrl = (u) => (typeof window !== 'undefined' && typeof window.resolveImageSrc === 'function') ? window.resolveImageSrc(u) : u;
  expanded.forEach(card => {
    if (card.image) card.image = resolveUrl(card.image);
    if (card.catalogGroupImage) card.catalogGroupImage = resolveUrl(card.catalogGroupImage);
    if (Array.isArray(card.images)) {
      card.images = card.images.map(resolveUrl).filter(Boolean);
    }
    if (Array.isArray(card.catalogVariants)) {
      card.catalogVariants = card.catalogVariants.map(v => {
        if (!v || typeof v !== 'object') return v;
        return {
          ...v,
          image: v.image ? resolveUrl(v.image) : v.image,
          images: Array.isArray(v.images) ? v.images.map(resolveUrl).filter(Boolean) : v.images
        };
      });
    }
  });

  return expanded;
};


// 画像未登録時・読み込み失敗時の共通プレースホルダー（NO IMAGE）
window.NO_IMAGE_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'><rect width='120' height='120' fill='%231c1c24' rx='12'/><text x='60' y='55' font-size='40' text-anchor='middle' dominant-baseline='middle'>🗿</text><text x='60' y='95' font-size='11' fill='%23888' font-weight='bold' text-anchor='middle' font-family='sans-serif'>NO IMAGE</text></svg>";

// === WORK_FOLDER_ASSETS_START ===
window.WORK_FOLDER_ASSETS = {
  "dot_osuwari_keyholder": {
    "raw": [
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_142207_001.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_143542_002.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_153943_003.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_153953_004.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154024_005.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154102_006.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154103_007.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154130_008.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154412_009.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154439_010.jpg",
      "images/kurima/dot_osuwari_keyholder/raw/dot_osuwari_keyholder_RAW_20261031_154514_011.jpg"
    ],
    "studio": [
      "images/kurima/dot_osuwari_keyholder/studio/20261031_ボクセルモアイキーホルダー_001_studio.png",
      "images/kurima/dot_osuwari_keyholder/studio/20261031_ボクセルモアイキーホルダー_002_studio.png",
      "images/kurima/dot_osuwari_keyholder/studio/20261031_ボクセルモアイキーホルダー_003_studio.png",
      "images/kurima/dot_osuwari_keyholder/studio/20261031_ボクセルモアイキーホルダー_004_studio.png",
      "images/kurima/dot_osuwari_keyholder/studio/ChatGPT 画像 2026年10月31日 15_42_06.png",
      "images/kurima/dot_osuwari_keyholder/studio/Moataro (1).jpg",
      "images/kurima/dot_osuwari_keyholder/studio/バッグに揺れるモノクロチャーム集.png",
      "images/kurima/dot_osuwari_keyholder/studio/日常に寄り添うモアイチャーム.png",
      "images/kurima/dot_osuwari_keyholder/studio/日常に寄り添うモアイチャーム1.png",
      "images/kurima/dot_osuwari_keyholder/cover.jpg"
    ]
  },
  "doyagao_moai": {
    "raw": [],
    "studio": [
      "images/kurima/doyagao_moai/studio/momohiki_doyagao.jpg",
      "images/kurima/doyagao_moai/IMG_1075_studio.png",
      "images/kurima/doyagao_moai/IMG_1076_studio.png",
      "images/kurima/doyagao_moai/IMG_1078_studio.png",
      "images/kurima/doyagao_moai/IMG_1079_studio.png",
      "images/kurima/doyagao_moai/IMG_1080_studio.png",
      "images/kurima/doyagao_moai/IMG_1081_studio.png"
    ]
  },
  "glasses_stand": {
    "raw": [
      "images/kurima/glasses_stand/raw/making/glasses_stand_MAKING_20261103_132352_001.mp4",
      "images/kurima/glasses_stand/raw/making/glasses_stand_MAKING_20261103_132401_002.mp4"
    ],
    "studio": [
      "images/kurima/glasses_stand/studio/Moataro.jpg",
      "images/kurima/glasses_stand/cover.jpg",
      "images/kurima/glasses_stand/movie.mp4"
    ]
  },
  "hadagi_osuwari_moai_pen": {
    "raw": [],
    "studio": [
      "images/kurima/hadagi_osuwari_moai_pen/studio/hadagi_trio_desk.jpg",
      "images/kurima/hadagi_osuwari_moai_pen/studio/tanktop_cover.jpg",
      "images/kurima/hadagi_osuwari_moai_pen/studio/tanktop_pair_pen.jpg"
    ]
  },
  "headphone_moai_vase": {
    "raw": [],
    "studio": [
      "images/kurima/headphone_moai_vase/cover.jpg"
    ]
  },
  "kangaeru_moai": {
    "raw": [],
    "studio": [
      "images/kurima/kangaeru_moai/kangaeru_01.jpg"
    ]
  },
  "keychain": {
    "raw": [],
    "studio": [
      "images/kurima/keychain/detail_01.jpg",
      "images/kurima/keychain/detail_02.jpg",
      "images/kurima/keychain/detail_03.png",
      "images/kurima/keychain/detail_04.png",
      "images/kurima/keychain/detail_05.png",
      "images/kurima/keychain/detail_06.png",
      "images/kurima/keychain/detail_07.png",
      "images/kurima/keychain/movie.mp4"
    ]
  },
  "machoi_moai_lure_stand": {
    "raw": [],
    "studio": [
      "images/kurima/machoi_moai_lure_stand/IMG_08245558_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_08248_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0841_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0843_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0844_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0845_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0846_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0851_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0852_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0853_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0858_studio.png",
      "images/kurima/machoi_moai_lure_stand/IMG_0861_studio.png"
    ]
  },
  "macho_moai_keyholder": {
    "raw": [
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162055_001.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162102_002.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162130_003.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162146_004.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162151_005.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_162222_006.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_163048_007.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_163056_008.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_163059_009.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_205737_010.jpg",
      "images/kurima/macho_moai_keyholder/raw/macho_moai_keyholder_RAW_20261101_205745_011.jpg",
      "images/kurima/macho_moai_keyholder/raw/making/macho_moai_keyholder_MAKING_20261101_212540_001.jpg"
    ],
    "studio": [
      "images/kurima/macho_moai_keyholder/studio/15704196-82ad-4bb5-ad26-3b43dda68172.png",
      "images/kurima/macho_moai_keyholder/studio/4d924d16-4899-44d9-857b-d36e813cef4d.png",
      "images/kurima/macho_moai_keyholder/studio/まっちょモアイキーホルダー_master.png",
      "images/kurima/macho_moai_keyholder/macho_moai_keyholder.jpg"
    ]
  },
  "macho_moai_pen": {
    "raw": [],
    "studio": [
      "images/kurima/macho_moai_pen/studio/まっちょモアイペン立て_master.png",
      "images/kurima/macho_moai_pen/detail_01.png",
      "images/kurima/macho_moai_pen/detail_02.png",
      "images/kurima/macho_moai_pen/detail_03.png",
      "images/kurima/macho_moai_pen/detail_04.png"
    ]
  },
  "mark2_blight": {
    "raw": [
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_195205_001.mp4",
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_202353_002.mp4",
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_202423_003.mp4",
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_202508_004.mp4",
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_202526_005.mp4",
      "images/kurima/mark2_blight/raw/making/mark2_blight_MAKING_20261111_202541_006.mp4"
    ],
    "studio": [
      "images/kurima/mark2_blight/studio/Moataro.jpg",
      "images/kurima/mark2_blight/mark2_blight.jpg"
    ]
  },
  "mini_osuwari_keychain": {
    "raw": [],
    "studio": [
      "images/kurima/mini_osuwari_keychain/1_studio.png",
      "images/kurima/mini_osuwari_keychain/2_studio.png",
      "images/kurima/mini_osuwari_keychain/3_studio.png",
      "images/kurima/mini_osuwari_keychain/4_studio.png",
      "images/kurima/mini_osuwari_keychain/5_studio.png",
      "images/kurima/mini_osuwari_keychain/IMG_9406_studio.png",
      "images/kurima/mini_osuwari_keychain/IMG_9407_studio.png",
      "images/kurima/mini_osuwari_keychain/IMG_9411_studio.png"
    ]
  },
  "moairobo_friendship_set": {
    "raw": [],
    "studio": [
      "images/kurima/moairobo_friendship_set/IMG_1089_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1092_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1094_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1096_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1097_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1098_studio.png",
      "images/kurima/moairobo_friendship_set/IMG_1099_studio.png"
    ]
  },
  "moai_dance_test": {
    "raw": [
      "images/kurima/moai_dance_test/raw/making/moai_dance_test_MAKING_20261107_220631_001.jpg",
      "images/kurima/moai_dance_test/raw/moai_dance_test_RAW_20261031_144136_001.jpg",
      "images/kurima/moai_dance_test/raw/moai_dance_test_RAW_20261108_183729_001.mp4",
      "images/kurima/moai_dance_test/raw/moai_dance_test_RAW_20261108_183742_002.jpg",
      "images/kurima/moai_dance_test/raw/moai_dance_test_RAW_20261108_183749_003.jpg",
      "images/kurima/moai_dance_test/raw/moai_dance_test_RAW_20261108_183752_004.jpg"
    ],
    "studio": [
      "images/kurima/moai_dance_test/moai_dance_test.jpg"
    ]
  },
  "moai_giveup": {
    "raw": [],
    "studio": [
      "images/kurima/moai_giveup/studio/ChatGPT 画像 2026年11月7日 21_21_15.png",
      "images/kurima/moai_giveup/moai_giveup_sub_0.jpg",
      "images/kurima/moai_giveup/moai_giveup.jpg"
    ]
  },
  "moai_highleg": {
    "raw": [
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220608_001.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220639_002.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220709_003.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220716_004.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220728_005.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261104_220738_006.jpg",
      "images/kurima/moai_highleg/raw/moai_highleg_RAW_20261110_213336_007.jpg"
    ],
    "studio": [
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_17_22-1.png",
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_17_52-2.png",
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_17_56-3.png",
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_19_07-4.png",
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_19_12-5.png",
      "images/kurima/moai_highleg/studio/ChatGPT 画像 2026年11月4日 22_19_16-6.png",
      "images/kurima/moai_highleg/studio/ハイレグモアイ_master.png"
    ]
  },
  "moai_incense": {
    "raw": [],
    "studio": [
      "images/kurima/moai_incense/detail_01.jpg",
      "images/kurima/moai_incense/detail_02.jpg"
    ]
  },
  "moai_loscut": {
    "raw": [
      "images/kurima/moai_loscut/raw/making/moai_loscut_MAKING_20261106_205042_001.jpg",
      "images/kurima/moai_loscut/raw/making/moai_loscut_MAKING_20261106_205046_002.jpg",
      "images/kurima/moai_loscut/raw/making/moai_loscut_MAKING_20261106_205056_003.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083031_001.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083039_002.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083047_003.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083054_004.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083104_005.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083108_006.jpg",
      "images/kurima/moai_loscut/raw/moai_loscut_RAW_20261107_083130_007.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201128_001.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201205_002.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201208_003.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201228_004.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201236_005.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201311_006.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201313_007.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201319_008.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201326_009.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201350_010.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201433_011.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201438_012.jpg",
      "images/kurima/moai_loscut/raw/moai_losscut_RAW_20261105_201447_013.jpg"
    ],
    "studio": [
      "images/kurima/moai_loscut/studio/20261105.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_27_08-1.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_28_08-2.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_28_21-3.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_28_26-4.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_29_02-5.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_29_06-6.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_34_12-1.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_34_27-2.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_34_38-3.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_34_42-4.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_34_55-5.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_35_00-6.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_35_04-7.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_35_09-8.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_35_14-9.png",
      "images/kurima/moai_loscut/studio/ChatGPT 画像 2026年11月5日 20_35_18-10.png",
      "images/kurima/moai_loscut/studio/含み損モアイ_master.png",
      "images/kurima/moai_loscut/studio/含み損モアイ_master2.png",
      "images/kurima/moai_loscut/moai_loscut_sub_0.jpg"
    ]
  },
  "moai_Noliferobot": {
    "raw": [
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261108_201451_001.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261108_201500_002.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_203140_003.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_203143_004.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210559_005.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210607_006.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210703_007.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210733_001.mp4",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210846_002.mp4",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210923_008.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210931_009.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210941_010.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210945_011.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210950_012.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_210954_013.jpg",
      "images/kurima/moai_Noliferobot/raw/making/moai_Noliferobot_MAKING_20261109_211018_014.jpg"
    ],
    "studio": [
      "images/kurima/moai_Noliferobot/studio/人生ままならぬロボット_「前のめり」_master.png",
      "images/kurima/moai_Noliferobot/moai_Noliferobot.jpg"
    ]
  },
  "moai_robo_mk2": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_mk2/action_01.png",
      "images/kurima/moai_robo_mk2/action_02.png",
      "images/kurima/moai_robo_mk2/action_03.png",
      "images/kurima/moai_robo_mk2/duo_01.png",
      "images/kurima/moai_robo_mk2/duo_02.png",
      "images/kurima/moai_robo_mk2/hand_01.png",
      "images/kurima/moai_robo_mk2/hand_02.png",
      "images/kurima/moai_robo_mk2/hat_01.png",
      "images/kurima/moai_robo_mk2/hat_02.png",
      "images/kurima/moai_robo_mk2/hat_03.png",
      "images/kurima/moai_robo_mk2/hat_04.png",
      "images/kurima/moai_robo_mk2/laying_01.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_23.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_24.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_25.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_26.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_27.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_28.png",
      "images/kurima/moai_robo_mk2/moai_robo_mk2_29.png",
      "images/kurima/moai_robo_mk2/movie.mp4",
      "images/kurima/moai_robo_mk2/parts_01.png",
      "images/kurima/moai_robo_mk2/parts_02.png",
      "images/kurima/moai_robo_mk2/parts_03.png",
      "images/kurima/moai_robo_mk2/parts_04.png",
      "images/kurima/moai_robo_mk2/stand_01.png",
      "images/kurima/moai_robo_mk2/stand_02.png",
      "images/kurima/moai_robo_mk2/stand_03.png",
      "images/kurima/moai_robo_mk2/stand_04.png"
    ]
  },
  "moai_robo_mk2_blue": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_mk2_blue/cover.png"
    ]
  },
  "moai_robo_mk2_gold": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_mk2_gold/moai_custom_parts.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_01.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_02.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_03.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_04.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_05.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_06.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_07.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_08.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_09.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_10.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_mk2_gold_11.png",
      "images/kurima/moai_robo_mk2_gold/moai_robo_stand.png"
    ]
  },
  "moai_robo_mk2_gray": {
    "raw": [
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080105_001.mp4",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080123_002.mp4",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080132_003.mp4",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080138_004.mp4",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080144_001.jpg",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_080149_002.jpg",
      "images/kurima/moai_robo_mk2_gray/raw/making/moai_robo_mk2_gray_MAKING_20261107_084110_005.mp4"
    ],
    "studio": [
      "images/kurima/moai_robo_mk2_gray/studio/action_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/action_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/action_03.png",
      "images/kurima/moai_robo_mk2_gray/studio/duo_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/duo_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/hand_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/hand_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/hat_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/hat_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/hat_03.png",
      "images/kurima/moai_robo_mk2_gray/studio/hat_04.png",
      "images/kurima/moai_robo_mk2_gray/studio/laying_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_23.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_24.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_25.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_26.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_27.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_28.png",
      "images/kurima/moai_robo_mk2_gray/studio/moai_robo_mk2_29.png",
      "images/kurima/moai_robo_mk2_gray/studio/movie.mp4",
      "images/kurima/moai_robo_mk2_gray/studio/parts_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/parts_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/parts_03.png",
      "images/kurima/moai_robo_mk2_gray/studio/parts_04.png",
      "images/kurima/moai_robo_mk2_gray/studio/stand_01.png",
      "images/kurima/moai_robo_mk2_gray/studio/stand_02.png",
      "images/kurima/moai_robo_mk2_gray/studio/stand_03.png",
      "images/kurima/moai_robo_mk2_gray/studio/stand_04.png",
      "images/kurima/moai_robo_mk2_gray/cover.jpg"
    ]
  },
  "moai_robo_mk2_pink": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_mk2_pink/cover.png"
    ]
  },
  "moai_robo_mk2_trio": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_mk2_trio/cover.jpg"
    ]
  },
  "moai_robo_stand": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_stand/IMG_9547_studio.png",
      "images/kurima/moai_robo_stand/IMG_9553_studio.png",
      "images/kurima/moai_robo_stand/IMG_9556_studio.png",
      "images/kurima/moai_robo_stand/IMG_9560_studio.png",
      "images/kurima/moai_robo_stand/IMG_9561_studio.png",
      "images/kurima/moai_robo_stand/IMG_9562_studio.png",
      "images/kurima/moai_robo_stand/IMG_9564_studio.png",
      "images/kurima/moai_robo_stand/moai_robo_mk2_gold_01.png",
      "images/kurima/moai_robo_stand/moai_robo_mk2_gold_03.png",
      "images/kurima/moai_robo_stand/moai_robo_mk2_gold_09.png",
      "images/kurima/moai_robo_stand/movie.mp4",
      "images/kurima/moai_robo_stand/stand_01.jpg"
    ]
  },
  "moai_robo_strawmilk": {
    "raw": [
      "images/kurima/moai_robo_strawmilk/raw/making/moai_robo_strawmilk_MAKING_20261102_172557_001.jpg"
    ],
    "studio": [
      "images/kurima/moai_robo_strawmilk/movie.mp4",
      "images/kurima/moai_robo_strawmilk/strawmilk_01.png",
      "images/kurima/moai_robo_strawmilk/strawmilk_02.png",
      "images/kurima/moai_robo_strawmilk/strawmilk_03.png"
    ]
  },
  "moai_robo_yogurt_lover": {
    "raw": [],
    "studio": [
      "images/kurima/moai_robo_yogurt_lover/moai_robo_yogurt_lover_11.png",
      "images/kurima/moai_robo_yogurt_lover/moai_robo_yogurt_lover_12.png",
      "images/kurima/moai_robo_yogurt_lover/movie.mp4",
      "images/kurima/moai_robo_yogurt_lover/yogurt_01.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_02.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_03.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_04.jpg",
      "images/kurima/moai_robo_yogurt_lover/yogurt_05.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_06.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_07.png",
      "images/kurima/moai_robo_yogurt_lover/yogurt_08.png"
    ]
  },
  "mob_moai_robo": {
    "raw": [],
    "studio": [
      "images/kurima/mob_moai_robo/main.jpg",
      "images/kurima/mob_moai_robo/mobmoai_01.png",
      "images/kurima/mob_moai_robo/mobmoai_04.png",
      "images/kurima/mob_moai_robo/mobmoai_05.png",
      "images/kurima/mob_moai_robo/mobmoai_06.png",
      "images/kurima/mob_moai_robo/mobmoai_07.png",
      "images/kurima/mob_moai_robo/mobmoai_08.png"
    ]
  },
  "naisho_moai": {
    "raw": [],
    "studio": [
      "images/kurima/naisho_moai/naisho_01.jpg",
      "images/kurima/naisho_moai/naisho_02.jpg",
      "images/kurima/naisho_moai/naisho_03.jpg",
      "images/kurima/naisho_moai/naisho_05.jpg",
      "images/kurima/naisho_moai/naisho_moai_6.png"
    ]
  },
  "nitto_osuwari_moai_penstand": {
    "raw": [
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151720_001.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151737_002.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151747_003.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151805_004.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151818_005.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151829_006.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151852_007.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261206_151900_008.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261209_202602_009.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261209_202613_010.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261209_202623_011.jpg",
      "images/kurima/nitto_osuwari_moai_penstand/raw/nitto_osuwari_moai_penstand_RAW_20261209_202640_012.jpg"
    ],
    "studio": [
      "images/kurima/nitto_osuwari_moai_penstand/studio/20261101.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/003_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/003_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/004_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/004_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/005_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/005_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/006_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/006_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/007_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/007_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/008_A.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/edited_20261206/008_B2.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/009_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/009_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/010_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/010_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/011_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/011_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/012_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/generated_scenes_20261209/012_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/ニットおすわりモアイペン立て_master.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/モアイ型ペンホルダーのデスク風景-4.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/モアイ型ペンホルダーのデスク風景-6.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/モアイ型ペン立てとコーヒーブレイク-5.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/モアイ型ペン立てと仕事机-1.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/モアイ型ペン立てのデスク風景-3.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/雪白と黒のモアイ型ペンホルダー.png",
      "images/kurima/nitto_osuwari_moai_penstand/studio/木製デスクのモアイ型ペン立て-2.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/001_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/001_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/002_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/002_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/003_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/003_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/004_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/004_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/005_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/005_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/006_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/006_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/007_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/007_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/008_home.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_all_angles/008_office.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_v2/home_desk.png",
      "images/kurima/nitto_osuwari_moai_penstand/generated_scenes_v2/office_desk.png",
      "images/kurima/nitto_osuwari_moai_penstand/nitto_osuwari_moai_penstand.jpg"
    ]
  },
  "nomidakure_moai_robo": {
    "raw": [],
    "studio": [
      "images/kurima/nomidakure_moai_robo/nomidakure_01.png",
      "images/kurima/nomidakure_moai_robo/nomidakure_02.png",
      "images/kurima/nomidakure_moai_robo/nomidakure_03.png"
    ]
  },
  "nukayorokobi_moai_pen": {
    "raw": [],
    "studio": [
      "images/kurima/nukayorokobi_moai_pen/nukayorokobi_01.png",
      "images/kurima/nukayorokobi_moai_pen/nukayorokobi_02.png",
      "images/kurima/nukayorokobi_moai_pen/nukayorokobi_03.png",
      "images/kurima/nukayorokobi_moai_pen/nukayorokobi_04.png",
      "images/kurima/nukayorokobi_moai_pen/nukayorokobi_05.jpg"
    ]
  },
  "osuwari_moai_pen": {
    "raw": [
      "images/kurima/osuwari_moai_pen/raw/making/osuwari_moai_pen_MAKING_20261101_221127_001.jpg",
      "images/kurima/osuwari_moai_pen/raw/osuwari_moai_pen_RAW_20261031_150436_001.jpg"
    ],
    "studio": [
      "images/kurima/osuwari_moai_pen/cover.jpg"
    ]
  },
  "positive_moai_pen": {
    "raw": [],
    "studio": [
      "images/kurima/positive_moai_pen/positive_moai_hachimaki.png",
      "images/kurima/positive_moai_pen/positive_moai_pen_4.png",
      "images/kurima/positive_moai_pen/positive_sub_01.png"
    ]
  },
  "red_moairobo": {
    "raw": [],
    "studio": [
      "images/kurima/red_moairobo/IMG_1065_studio.png",
      "images/kurima/red_moairobo/IMG_1066_studio.png",
      "images/kurima/red_moairobo/IMG_1067_studio_blue.png",
      "images/kurima/red_moairobo/IMG_1069_studio.png"
    ]
  },
  "tasogare_moai": {
    "raw": [],
    "studio": [
      "images/kurima/tasogare_moai/detail_01.jpg",
      "images/kurima/tasogare_moai/detail_02.jpg",
      "images/kurima/tasogare_moai/detail_03.jpg",
      "images/kurima/tasogare_moai/detail_04.jpg",
      "images/kurima/tasogare_moai/detail_05.jpg",
      "images/kurima/tasogare_moai/detail_06.jpg",
      "images/kurima/tasogare_moai/detail_07.jpg",
      "images/kurima/tasogare_moai/detail_08.jpg",
      "images/kurima/tasogare_moai/detail_09.jpg"
    ]
  },
  "tegotae_moai_pen": {
    "raw": [],
    "studio": [
      "images/kurima/tegotae_moai_pen/tegotae_01.png",
      "images/kurima/tegotae_moai_pen/tegotae_02.png"
    ]
  },
  "trio_collab": {
    "raw": [],
    "studio": [
      "images/kurima/trio_collab/studio/trio_collab_desk.jpg",
      "images/kurima/trio_collab/studio/trio_collab_master.jpg",
      "images/kurima/trio_collab/trio_collab_desk.jpg",
      "images/kurima/trio_collab/trio_collab_master.jpg"
    ]
  },
  "yatta_moai": {
    "raw": [],
    "studio": [
      "images/kurima/yatta_moai/IMG_1070_studio.png",
      "images/kurima/yatta_moai/IMG_1071_studio.png",
      "images/kurima/yatta_moai/IMG_1072_studio.png",
      "images/kurima/yatta_moai/IMG_1083_studio.png",
      "images/kurima/yatta_moai/okIMG_1073_studio.png"
    ]
  },
  "ハイレグモアイ_master": {
    "raw": [
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185141_001.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185148_002.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_003.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_004.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_005.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_006.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_007.jpg",
      "images/kurima/ハイレグモアイ_master/raw/making/ハイレグモアイ_master_MAKING_20261107_185154_008.jpg"
    ],
    "studio": [
      "images/kurima/ハイレグモアイ_master/ハイレグモアイ_master.jpg"
    ]
  }
};
// === WORK_FOLDER_ASSETS_END ===
