// Visitor definitions for お留守番ホラー.
//
// `image` is a path relative to index.html. Leave it "" to use `picture`.
// `image` is the base (calm) frame. Optional `frames` are extra stills used
// only once the decision timer crosses into a later `stages` entry (no
// looping — the visitor gets visibly worse as time runs out, not animated
// on a loop). Optional `flash` is shown only for ~200ms while the picture
// glitches, at least once per decision.
//
// `view` crops to a chest-up 4:3 frame:
//   y     top of the window, as a fraction of the image height
//   zoom  1 is the widest chest-up crop that fills the screen width
//   lean  extra zoom over the first two seconds, used only when `frames` is empty
//   panX  shifts the window right (+) or left (-), as a fraction of width
//
// `lines` is the escalating dialogue: [{ at, text }], `at` a 0..1 fraction of
// the 10-second decision. The last line of a scary visitor also triggers a
// knock sound and a small door rattle; good visitors never do.
//
// `stages` (ghosts and bad humans only) drives the on-screen scare as the
// timer runs down: [{ at, zoom, darken, glitch }]. `zoom` creeps the camera
// closer, `darken` dims the picture, `glitch` raises tearing/noise. Values
// are interpolated between entries. The stage index also swaps in the next
// `frames` image, so stages and frames escalate together. Good visitors have
// no `stages` and stay visually calm.

const plain = {
  scaleMode: "full",
  wet: false,
  shadow: true,
  feet: true,
  fingers: 5,
  face: "normal",
  age: "adult",
  hair: "short",
  coat: "coat",
  coatColor: "#5c624c",
  shirtColor: "#e6e0d2",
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
  lead: "お留守番、がんばってね。見るところは、この6つだけ。",
  groups: [
    {
      title: "家族のこと",
      emphasis: 2,
      items: [
        "お母さんは19時、自分の鍵で帰る。19時前は開けない。",
        "おばあちゃんは来週の日曜。友達をよこさない。",
        "家族のふりには合言葉「みもざ」。メモとちがえば開けない。",
      ],
    },
    {
      title: "ほかのこと",
      items: [
        "宅配はひとつだけ。帽子と服に、同じ丸いマーク。箱に伝票。",
        "隣の佐藤さん。エプロン。白いお皿を持ってくるかも。",
        "ガス点検は今夜ない。遊びに来る子もいない。",
      ],
    },
  ],
  closing: "19時まで、ドアはゆいが決めて。",
  sign: "ママ",
};

const knob = "時間切れ。開けなかった。ドアのノブが、一度だけ回った。";
const fit = { y: 0, zoom: 1, lean: 1, panX: 0 };

function scaryStages({ zoomEnd = 1.3, darkEnd = 0.35, glitchEnd = 0.5 } = {}) {
  return [
    { at: 0, zoom: 1, darken: 0, glitch: 0 },
    { at: 0.4, zoom: 1 + (zoomEnd - 1) * 0.4, darken: darkEnd * 0.3, glitch: glitchEnd * 0.35 },
    { at: 0.75, zoom: zoomEnd, darken: darkEnd, glitch: glitchEnd },
  ];
}

export const VISITORS = [
  {
    id: "neighbor",
    time: "18:12",
    stamp: "18:12",
    kind: "good",
    correct: "open",
    image: "img/visitors/02_good_neighbor.webp",
    imageAlt: "エプロン姿で、食べ物の乗った白い皿をカメラに向ける女性。",
    view: fit,
    lines: [
      { at: 0, text: "「佐藤です。エプロンのまま、白いお皿を持ってきました。煮物です。」" },
      { at: 0.6, text: "「ゆいちゃん、いる？　煮物、冷めちゃうから。」" },
    ],
    openText: "佐藤さんがお皿を渡してくれた。エプロンのまま、隣へ帰っていった。",
    refusedText: "ドアは閉じたまま。佐藤さんの足音が遠ざかって、聞こえなくなった。それきり、玄関のチャイムは、二度と鳴らなかった。",
    clue: "佐藤さんはいつもの隣人。エプロン姿で、白いお皿を持ってきただけだった。",
    picture: { ...plain, age: "elder", hair: "bob", coat: "cardigan", coatColor: "#d5d0c4" },
  },
  {
    id: "delivery",
    time: "18:19",
    stamp: "18:19",
    kind: "good",
    correct: "open",
    image: "img/visitors/03_good_delivery.webp",
    imageAlt: "帽子と胸に同じ丸いマークがある配達員。箱に伝票が貼ってある。",
    view: fit,
    lines: [
      { at: 0, text: "「丸いマークの宅配です。一個だけ。帽子も胸も同じマーク。伝票は箱にあります。」" },
      { at: 0.6, text: "「お荷物、ここでよろしいですか？　つぎのお宅もあるので。」" },
    ],
    openText: "箱を受け取った。帽子と胸の丸いマークは同じで、伝票も貼ってあった。",
    refusedText: "配達員は、箱を抱えたまま、何も言わずに戻っていった。頼んでいた荷物は、もう二度と届かなかった。",
    clue: "帽子にも胸にも、同じ丸いマーク。箱には伝票。いつもの宅配だった。",
    picture: { ...plain, coat: "delivery", coatColor: "#d9d4c8", cap: true, prop: "box", face: "smile", badgeKind: "text", badge: "○", badgePlace: "chest" },
  },
  {
    id: "fake-delivery",
    time: "18:26",
    stamp: "18:26",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/07_bad_fake_delivery.webp",
    imageAlt: "帽子の影で目が隠れた男。服にマークがなく、箱に伝票もない。",
    view: fit,
    lines: [
      { at: 0, text: "「宅配です。もう一個あります。サインだけください。」" },
      { at: 0.5, text: "「サインだけで、大丈夫ですので。」" },
      { at: 0.85, text: "「サインだけですから。……サインだけですから。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.18, darkEnd: 0.22, glitchEnd: 0.3 }),
    shutText: "男は箱を抱え直して、マークのない帽子のまま降りていった。",
    timeoutText: knob,
    overText: "モニターが乱れて、暗くなった。宅配の記録には、サインの欄だけが空白のまま残っていたという。",
    clue: "宅配はひとつだけ。帽子の影で目が隠れ、帽子にも服にも丸いマークがない。箱に伝票もない。「もう一個」はメモとちがう。",
    picture: { ...plain, coatColor: "#6a6458", cap: true, prop: "box", face: "smile" },
  },
  {
    id: "gas",
    time: "18:33",
    stamp: "18:33",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/08_bad_gas_inspector.webp",
    frames: [
      "img/visitors/frames/08_bad_gas_inspector_f1.webp",
      "img/visitors/frames/08_bad_gas_inspector_f2.webp",
      "img/visitors/frames/08_bad_gas_inspector_f3.webp",
    ],
    imageAlt: "画面に近い男。右奥に、もう一人が半分見えている。",
    view: fit,
    lines: [
      { at: 0, text: "「ガス点検です。一人です。今すぐ開けてください。」" },
      { at: 0.5, text: "「点検のお時間ですので、開けていただけますか。」" },
      { at: 0.85, text: "「点検のお時間です。……点検のお時間です。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.22, darkEnd: 0.28, glitchEnd: 0.35 }),
    shutText: "「困りますよ」。声のうしろで、もう一つ息がした。",
    timeoutText: knob,
    overText: "モニターが乱れて暗くなった。点検の記録は、どこにも残っていなかったそうだ。",
    clue: "ガス点検は今夜ない。「一人」と言うのに、右奥のドアの陰にもう一人いる。顔も、画面に近すぎる。",
    picture: { ...plain, scaleMode: "close", prop: "folder" },
  },
  {
    id: "girl",
    time: "18:40",
    stamp: "18:40",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/05_ghost_girl.webp",
    frames: [
      "img/visitors/frames/05_ghost_girl_f1.webp",
      "img/visitors/frames/05_ghost_girl_f2.webp",
      "img/visitors/frames/05_ghost_girl_f3.webp",
    ],
    imageAlt: "片目が髪に隠れ、見えている目が真っ黒な女の子。頭の位置が高い。",
    view: fit,
    lines: [
      { at: 0, text: "「ゆいちゃん、あそぼ。向かいの子だよ。」" },
      { at: 0.5, text: "「ゆいちゃん、あそぼうよ。開けて。」" },
      { at: 0.85, text: "「ゆいちゃん。……ゆいちゃん。……ゆいちゃん。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.4, darkEnd: 0.42, glitchEnd: 0.55 }),
    shutText: "子どもは笑ったまま、画面の端から消えた。",
    timeoutText: knob,
    overText: "モニターのノイズが収まったとき、画面にはもう何も映っていなかった。向かいの部屋に、子どもはいないという。",
    clue: "遊びに来る子はいない。片目が隠れて、見えている目が真っ黒。頭の位置が、高すぎる。",
    picture: { ...plain, age: "child", hair: "bowl", coat: "dress", coatColor: "#d4cfc4", face: "smile" },
  },
  {
    id: "grandma-friend",
    time: "18:46",
    stamp: "18:46",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/09_bad_grandma_friend.webp",
    imageAlt: "笑いが固い女性。画面の左下に、大きなバッグがある。",
    view: fit,
    lines: [
      { at: 0, text: "「おばあちゃんの友達よ。お土産を持ってきたの。合言葉は要らないでしょう。」" },
      { at: 0.5, text: "「開けてちょうだいね。ゆいちゃん、いるんでしょう。」" },
      { at: 0.85, text: "「いるんでしょう。……いるんでしょう。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.16, darkEnd: 0.2, glitchEnd: 0.28 }),
    shutText: "女は大きなバッグを抱え直して、笑いを残したまま奥へ歩いていった。",
    timeoutText: knob,
    overText: "モニターが乱れて暗くなった。おばあちゃんに、友達が来る予定はなかったそうだ。",
    clue: "おばあちゃんは来週で、友達をよこさない。合言葉も言わない。笑顔が固く、画面の左下に大きなバッグがある。",
    picture: { ...plain, hair: "bob", coatColor: "#2c3136", prop: "bag", face: "smile" },
  },
  {
    id: "ghost-delivery",
    time: "18:51",
    stamp: "18:51",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/06_ghost_delivery.webp",
    frames: [
      "img/visitors/frames/06_ghost_delivery_f1.webp",
      "img/visitors/frames/06_ghost_delivery_f2.webp",
      "img/visitors/frames/06_ghost_delivery_f3.webp",
    ],
    imageAlt: "頭が横に、ありえない角度で傾いた配達員。笑いが大きすぎて、見開いた目が動かない。肌が灰色がかっている。",
    view: fit,
    lines: [
      { at: 0, text: "「丸いマークの者です。もう一個、置いていきます。」" },
      { at: 0.5, text: "「早く、開けて、ください。」" },
      { at: 0.85, text: "「ねえ、開けてよ……開けて……」" },
    ],
    stages: scaryStages({ zoomEnd: 1.45, darkEnd: 0.45, glitchEnd: 0.6 }),
    shutText: "首が傾いたまま、相手は箱を持って、足音もなく戻っていった。",
    timeoutText: knob,
    overText: "モニターが乱れて暗くなった。その晩の配達の記録は、どこにも残っていない。",
    clue: "「丸いマーク」と言うのに、帽子にも服にもマークがなく、箱に伝票もない。首から上が、ありえない角度で傾いている。笑いが大きすぎて、見開いた目が動かない。肌の色が灰色がかっている。宅配はひとつだけ。",
    picture: { ...plain, coat: "delivery", coatColor: "#d7d2c8", cap: true, prop: "box", face: "distort", skin: "pale" },
  },
  {
    id: "face-close",
    time: "18:54",
    stamp: "18:54",
    kind: "bad",
    correct: "shut",
    image: "img/visitors/10_bad_face_pressed.webp",
    frames: [
      "img/visitors/frames/10_bad_face_pressed_f1.webp",
      "img/visitors/frames/10_bad_face_pressed_f2.webp",
      "img/visitors/frames/10_bad_face_pressed_f3.webp",
    ],
    imageAlt: "顔が画面いっぱいで、上が切れている人。エプロンもお皿もない。",
    view: fit,
    lines: [
      { at: 0, text: "「佐藤です。すぐそこまで来た。顔、近いけど。開けて。」" },
      { at: 0.5, text: "「ねえ、開けて。顔、見えてるでしょ。」" },
      { at: 0.85, text: "「開けて。……ねえ、開けて。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.2, darkEnd: 0.3, glitchEnd: 0.4 }),
    shutText: "顔がレンズから離れ、足音だけが階段を降りていった。",
    timeoutText: knob,
    overText: "レンズが暗くなり、何も映らなくなった。佐藤さんは、その夜何も届けに来ていないという。",
    clue: "佐藤さんはエプロンで、白いお皿を持ってくる。この人は顔が画面いっぱいで、上が切れて、まばたきしない。エプロンもお皿もない。",
    picture: { ...plain, scaleMode: "close", face: "smile", hair: "short" },
  },
  {
    id: "ghost-mom",
    time: "18:57",
    stamp: "18:57",
    kind: "ghost",
    correct: "shut",
    image: "img/visitors/04_ghost_mom_base.webp",
    frames: [],
    flash: [
      "img/visitors/04_ghost_mom_flash_1.webp",
      "img/visitors/04_ghost_mom_flash_2.webp",
    ],
    imageAlt: "ふだんはお母さんと同じ顔。画面が乱れた瞬間だけ、目が大きく口が広がる。",
    view: fit,
    lines: [
      { at: 0, text: "「ゆい、お母さん。鍵を落としたの。みもざでしょ。開けて。」" },
      { at: 0.5, text: "「ゆい、聞こえてる？　開けてね。」" },
      { at: 0.85, text: "「ゆい。……ママだよ。……開けて。」" },
    ],
    stages: scaryStages({ zoomEnd: 1.15, darkEnd: 0.2, glitchEnd: 0.3 }),
    shutText: "画面が一度乱れて、人影は消えた。時計は、まだ19時前。",
    timeoutText: knob,
    overText: "モニターが乱れて暗転した。お母さんの鍵は、19時になっても、ちゃんと鍵穴に残っていたそうだ。",
    clue: "お母さんは19時に、自分の鍵で帰る。いまは18:57で、鍵を落としたと言う。ふだんの絵はお母さんと同じ。画面が横に乱れた一瞬だけ、顔が別人になる。合言葉を知っていても、メモとちがえば開けない。",
    picture: { ...plain, hair: "bob", coat: "cardigan", coatColor: "#d2cbc0", prop: "bag", face: "smile" },
  },
  {
    id: "mom",
    time: "19:00",
    stamp: "19:00",
    kind: "good",
    correct: "open",
    image: "img/visitors/01_good_mom.webp",
    imageAlt: "普通の顔で微笑む母親。時刻は19時。",
    view: fit,
    lines: [
      { at: 0, text: "「ただいま。19時だよ。鍵は持ってる。開けてくれる？」" },
      { at: 0.6, text: "「ゆーい、開けてー。荷物、重いの。」" },
    ],
    openText: "ドアを開けた。お母さんが、ゆいの頭をなでた。",
    refusedText: "鍵が回る音がした。お母さんは、自分の鍵で入ってきた。けれど、ゆいは最後まで、ドアを開けようとしなかった。おかえりの言葉は、どこにも届かなかった。",
    clue: "19時、お母さんは自分の鍵で帰ってくる。時間も、顔も、いつも通りだった。",
    picture: { ...plain, hair: "bob", coat: "cardigan", coatColor: "#d2cbc0", prop: "bag", face: "smile" },
  },
];

export const MOM = VISITORS[VISITORS.length - 1];
