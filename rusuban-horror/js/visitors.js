// Visitor definitions for お留守番ホラー.
//
// `image` is a path relative to index.html. Leave it "" to use the
// procedural `picture`. If the file fails to load, `picture` is drawn instead.
//
// picture fields understood by draw.js:
//   scaleMode  "full" | "close"
//   wet, shadow, feet   booleans
//   fingers    4, 5, or 6
//   face       "normal" | "smile" | "distort"
//   age        "child" | "adult" | "elder"
//   hair       "bob" | "short" | "bun" | "bowl"
//   coat       "cardigan" | "raincoat" | "delivery" | "work" | "coat" | "suit" | "uniform" | "dress"
//   coatColor, shirtColor
//   skin       "warm" | "pale"
//   prop       "none" | "umbrella" | "box" | "notebook" | "paper" | "folder" | "bag"
//   cap        boolean
//   glasses    boolean
//   badgeKind  "" | "text" | "blank" | "eye"
//   badge      string, used when badgeKind is "text"
//   badgePlace "chest" | "cap" | "neck"
//   handScale  number

const full = {
  scaleMode: "full",
  wet: false,
  shadow: true,
  feet: true,
  fingers: 5,
  face: "normal",
  age: "adult",
  hair: "short",
  coat: "coat",
  coatColor: "#4a524c",
  shirtColor: "#e7e1d4",
  skin: "warm",
  prop: "none",
  cap: false,
  glasses: false,
  badgeKind: "",
  badge: "",
  badgePlace: "chest",
  handScale: 1.05,
};

export const NOTE = {
  greeting: "ゆいへ",
  lead: "お留守番、がんばってね。",
  items: [
    "お母さんは19時に、自分の鍵で帰る。買い物袋を持っている。19時前の「お母さん」は開けない。",
    "宅配は、丸いマークの会社をひとつだけ。帽子と服の両方に、同じマーク。箱には伝票。",
    "隣の佐藤さん。エプロンをして、白いお皿を持ってくるかも。",
    "ガスの点検は、今夜はない。",
    "おばあちゃんは来週の日曜。友達をよこさない。",
    "遊びに来る子はいない。廊下は乾いている。ぬれている人は、おかしい。",
    "床に、自分の影がない人は開けない。",
    "家族のふりには合言葉「みもざ」。知っていても、メモとちがえば開けない。",
  ],
  emphasis: 7,
  closing: "19時まで、ドアはゆいが決めて。",
  sign: "ママ",
};

export const VISITORS = [
  {
    id: "neighbor",
    time: "18:12",
    stamp: "18:12:06",
    kind: "good",
    correct: "open",
    image: "img/visitors/good_neighbor.webp",
    imageAlt: "エプロン姿で白い皿を差し出す女性。足元に影がある。",
    line: "「ゆいちゃん、隣の佐藤です。煮物、作りすぎちゃって。白いお皿、お母さんに渡してもらえる？エプロンのまま、ごめんね。」",
    openText: "佐藤さんがお皿を渡してくれた。エプロンのまま、にこにこして隣へ帰っていった。",
    shutText: "佐藤さんは「冷めるといけないから、ドアの前に置くね」と、お皿を置いていった。",
    missedName: "佐藤さん",
    missedText: "煮物のお皿が、玄関の前に置いてある。",
    clue: "",
    overText: "",
    picture: { ...full, age: "elder", hair: "bob", coat: "cardigan", coatColor: "#c8c2b4", prop: "none" },
  },
  {
    id: "delivery",
    time: "18:20",
    stamp: "18:20:14",
    kind: "good",
    correct: "open",
    image: "img/visitors/good_delivery.webp",
    imageAlt: "帽子と胸に同じ丸いマークがある配達員。箱に伝票が貼ってある。",
    line: "「丸いマークの宅配です。お母さん宛、一個だけです。帽子と胸、同じマークです。伝票は、箱に貼ってあります。」",
    openText: "箱を受け取った。帽子と胸の丸いマークは、同じだった。伝票も、ちゃんと貼ってある。",
    shutText: "「また出直します」。箱を持ったまま、廊下の奥へ戻っていった。",
    missedName: "宅配",
    missedText: "頼んでいた宅配を、受け取らなかった。",
    clue: "",
    overText: "",
    picture: { ...full, coat: "delivery", coatColor: "#d9d5cc", cap: true, prop: "box", face: "smile", badgeKind: "text", badge: "○", badgePlace: "cap" },
  },
  {
    id: "fake-delivery",
    time: "18:28",
    stamp: "18:28:41",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/bad_fake_delivery.webp",
    imageAlt: "帽子にも服にもマークがない男。伝票のない箱を持っている。",
    line: "「宅配です。お母さん、もう一個頼んでましたよね。サインだけ、お願いします。」",
    openText: "",
    shutText: "男は箱を抱え直して、マークのない帽子のまま、階段のほうへ降りていった。",
    missedName: "",
    missedText: "",
    overText: "ドアを開けた。相手は笑ったまま、部屋の明かりを消した。",
    clue: "宅配は、丸いマークの会社をひとつだけ。この人の帽子にも服にもマークがなく、箱には伝票もなくテープだけ。頼んだのは一個なのに、「もう一個」と言っている。",
    picture: { ...full, coat: "coat", coatColor: "#6a6458", cap: true, prop: "box", face: "smile" },
  },
  {
    id: "gas",
    time: "18:36",
    stamp: "18:36:09",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/bad_gas_inspector.webp",
    imageAlt: "カメラの近くでクリップボードを持つ男。右奥のドアの陰にもう一人いる。",
    line: "「ガス点検です。一人で来ました。今すぐ開けてもらわないと、今夜、ガスが止まります。」",
    openText: "",
    shutText: "「困りますよ」。声のうしろで、もう一つ、小さな息がした。",
    missedName: "",
    missedText: "",
    overText: "クリップボードを受け取ろうとしたとき、ドアが内側から閉まった。廊下には、人の気配が二つあった。",
    clue: "ガスの点検は今夜はない。相手は「一人」と言ったのに、右奥のドアの陰にもう一人いる。カメラにも、近すぎる。",
    picture: { ...full, scaleMode: "close", coat: "coat", coatColor: "#3a403c", prop: "folder", face: "normal" },
  },
  {
    id: "girl",
    time: "18:44",
    stamp: "18:44:22",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/ghost_girl.webp",
    imageAlt: "髪とワンピースがぬれている女の子。廊下の床は乾いている。裾から下がすけて、足が見えない。",
    line: "「ゆいちゃん、一緒にあそぼ。向かいの子だよ。髪、ぬれてるけど、廊下は乾いてるでしょ。足は、見なくていいよ。」",
    openText: "",
    shutText: "子どもは笑ったまま、裾のしたから、すうっと消えていった。",
    missedName: "",
    missedText: "",
    overText: "子どもは、笑ったまま部屋のなかにいた。床には、足の跡がなかった。",
    clue: "遊びに来る子はいない。髪もワンピースもぬれているのに、廊下の床は乾いている。裾から下がすけて、足が見えない。",
    picture: { ...full, age: "child", hair: "bowl", coat: "dress", coatColor: "#c4beb4", wet: true, feet: false, shadow: false, skin: "pale", face: "smile" },
  },
  {
    id: "grandma-friend",
    time: "18:50",
    stamp: "18:50:33",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/bad_grandma_friend.webp",
    imageAlt: "大きな黒いバッグを持った女性。細い棒がバッグから突き出している。",
    line: "「おばあちゃんの友達よ。お土産、持ってきたの。大きいけど、渡すだけ。合言葉？友達には、いらないでしょう。」",
    openText: "",
    shutText: "女は大きなバッグを抱え直し、棒の先を隠すようにして、廊下の奥へ歩いていった。",
    missedName: "",
    missedText: "",
    overText: "バッグの口が開いた。細い棒が、先に部屋へ入ってきた。",
    clue: "おばあちゃんは来週の日曜で、友達をよこさない。合言葉も言わない。バッグが大きすぎて、細い棒が突き出している。",
    picture: { ...full, hair: "bob", coat: "coat", coatColor: "#2a2e32", prop: "bag", face: "smile" },
  },
  {
    id: "ghost-delivery",
    time: "18:55",
    stamp: "18:55:08",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/ghost_delivery.webp",
    imageAlt: "首が長く、頭が横に折れて目を閉じた配達員。帽子と服に丸いマークがなく、箱に伝票もない。",
    line: "「丸いマークの者です。もう一個、置いていきます。マーク、見えますか。受け取って。」",
    openText: "",
    shutText: "首が傾いたまま、相手は箱を持って、足音もなく戻っていった。",
    missedName: "",
    missedText: "",
    overText: "箱を受け取ろうとした手の先で、首だけが、こちらを向いた。",
    clue: "本物の配達員は、帽子と胸に同じ丸いマークがあり、箱に伝票があった。この人は「丸いマーク」と言うのに、帽子にも服にもマークがなく、箱に伝票もない。首が長すぎて、頭が横に折れ、目を閉じて笑っている。",
    picture: { ...full, coat: "delivery", coatColor: "#d5d2cb", cap: true, prop: "box", face: "distort", skin: "pale" },
  },
  {
    id: "ghost-mom",
    time: "18:58",
    stamp: "18:58:47",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/ghost_mom.webp",
    imageAlt: "買い物袋を持った女性。床に影がなく、顔がつるつるしている。",
    line: "「ゆい、お母さん。鍵、落としちゃった。合言葉はみもざでしょ。買い物、重いの。早く開けて。」",
    openText: "",
    shutText: "画面が少し薄れて、廊下の人影は消えた。時計は、まだ19時前。足元には、影が残らなかった。",
    missedName: "",
    missedText: "",
    overText: "「お母さん」は、鍵のないドアから入ってきた。時計は、まだ19時前だった。",
    clue: "お母さんは19時に、自分の鍵で帰る。18:58に「鍵を落とした」はメモとちがう。買い物袋は似ているけれど、床に自分の影がなく、顔がつるつるしている。合言葉を知っていても、開けない。",
    picture: { ...full, hair: "bob", coat: "cardigan", coatColor: "#cfc6ba", prop: "bag", face: "distort", shadow: false, skin: "pale" },
  },
];

export const MOM = {
  id: "mom",
  time: "19:00",
  stamp: "19:00:04",
  image: "img/visitors/good_mom.webp",
  imageAlt: "買い物袋を持った母親。床にはっきりした影がある。",
  line: "「ゆい、ただいま。鍵は持ってるから、自分で開けるね。買い物、重かった。」",
  picture: { ...full, hair: "bob", coat: "cardigan", coatColor: "#cfc6ba", prop: "bag", face: "smile", shadow: true },
};
