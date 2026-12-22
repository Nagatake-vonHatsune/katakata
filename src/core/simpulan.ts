// Simpulan Bahasa (Lanjutan): common Malay idioms built from body words, in seven sets (hati, tangan, kaki, mata, mulut,
// kepala, and tulang · darah · muka). Pure data and generators (no DOM), so every string is unit-tested
// (tests/unit/simpulan.test.ts): each idiom is a live ledger row, its meaning is that row's Meaning or one of its sense
// glosses, and every word of every example sentence is a live ledger row.
//
// Sources (Sam, 12 Dec 2026: «common simpulan bahasa, the hati, tangan, kaki, etc. Series»): each idiom was checked in
// DBP's PRPM (Kamus Dewan Edisi Keempat, or Kamus Pelajar Edisi Kedua where Kamus Dewan has no entry); «goyang kaki» from
// Kamus Peribahasa Melayu as cited in Jurnal Pengajian Melayu (UM, 2025), «kaki bola» from the figurative sense of «kaki» in
// DBP's Tesaurus. Idioms whose meaning differs by source («ambil hati», «kepala angin», «ringan tangan», «berat tangan») and
// ones DBP does not list («pasang telinga») are left out. The ledger row's KD4 check and reference columns say which source.
//
// 22 Dec 2026 (Sam: «I prefer to focus on the common ones as a priority so if there are other common idioms please add them in»):
// nine more, each checked in PRPM: kaki judi, kaki botol, mata air (KD4 bp), gelap mata, buah mulut, berat kepala, kepala udang,
// tangan besi (KD4), makan hati (Kamus Pelajar). Every set now has six or more.
//
// The Japanese is a draft until native review (ja_review: pending). Practice only: nothing is written.

export type SimpulanSet = 'hati' | 'tangan' | 'kaki' | 'mata' | 'mulut' | 'kepala' | 'lain';
export const SIMPULAN_SETS: SimpulanSet[] = ['hati', 'tangan', 'kaki', 'mata', 'mulut', 'kepala', 'lain'];
/** The body words each set is built on (the set «lain» has three). */
export const SET_WORDS: Record<SimpulanSet, string[]> = {
  hati: ['hati'], tangan: ['tangan'], kaki: ['kaki'], mata: ['mata'], mulut: ['mulut'], kepala: ['kepala'], lain: ['tulang', 'darah', 'muka'],
};
export const SET_EMOJI: Record<SimpulanSet, string> = { hati: '❤️', tangan: '✋', kaki: '🦶', mata: '👁️', mulut: '👄', kepala: '🧠', lain: '🦴' };
/** The body words a «which body word?» question offers (each a live ledger row; «tulang» is not a ledger word, so its idioms get a meaning question instead). */
export const BODY_WORDS = ['hati', 'tangan', 'kaki', 'mata', 'mulut', 'kepala', 'darah', 'muka'];

export interface Two { en: string; ja: string }
export interface Idiom {
  /** Ledger row. */
  id: string;
  ms: string;
  set: SimpulanSet;
  /** The body word in the idiom (one of SET_WORDS for its set). */
  body: string;
  /** Meaning group: two idioms with the same tag are never offered against each other. */
  tag: string;
  /** The ledger row's Meaning, one of its «; » parts, or one of its sense glosses (EN and JA). */
  meaning: Two;
  /** The word-for-word picture, offered as the trap in a meaning question. */
  literal: Two;
  example: { ms: string; en: string; ja: string };
  /** A usage note (when the idiom needs one). */
  note?: Two;
}

const I = (id: string, ms: string, set: SimpulanSet, body: string, tag: string, meaning: Two, literal: Two, example: Idiom['example'], note?: Two): Idiom => ({ id, ms, set, body, tag, meaning, literal, example, note });

export const IDIOMS: Idiom[] = [
  // ❤️ hati
  I('L-2067', 'baik hati', 'hati', 'hati', 'help', { en: 'kind-hearted, always ready to help', ja: '親切な・心優しい' }, { en: 'a good heart (the organ)', ja: '健康な心臓' },
    { ms: 'Jiran saya sangat baik hati. Dia selalu menolong kami.', en: 'My neighbour is very kind. She always helps us.', ja: '隣の人はとても親切です。いつも私たちを助けてくれます。' }),
  I('L-2068', 'murah hati', 'hati', 'hati', 'generous', { en: 'generous', ja: '気前がいい・心が広い' }, { en: 'a cheap heart', ja: '安い心' },
    { ms: 'Bos kami murah hati. Dia selalu membayar makan tengah hari kami.', en: 'Our boss is generous. He always pays for our lunch.', ja: '上司は気前がいいです。いつも昼ごはんをおごってくれます。' },
    { en: '«murah» is cheap, but «murah hati» is always praise: a heart that gives easily.', ja: '«murah» は「安い」ですが、«murah hati» は必ずほめ言葉です（惜しまず与える心）。' }),
  I('L-2069', 'tinggi hati', 'hati', 'hati', 'proud', { en: 'arrogant, proud', ja: '高慢な・お高くとまった' }, { en: 'a tall heart', ja: '背の高い心' },
    { ms: 'Selepas dia menang, dia jadi tinggi hati.', en: 'After she won, she became arrogant.', ja: '勝ってから、彼女は高慢になりました。' }),
  I('L-2070', 'kecil hati', 'hati', 'hati', 'hurt', { en: 'hurt, a little offended', ja: '気を悪くした・傷ついた' }, { en: 'a small heart', ja: '小さい心臓' },
    { ms: 'Adik kecil hati kerana kami lupa hari jadi dia.', en: 'My little brother was hurt because we forgot his birthday.', ja: '弟は誕生日を忘れられて、気を悪くしました。' }),
  I('L-2071', 'panas hati', 'hati', 'hati', 'angry', { en: 'very angry', ja: '腹が立った・頭にきた' }, { en: 'a hot heart (a fever)', ja: '熱い心臓（熱がある）' },
    { ms: 'Saya panas hati kerana bas itu lambat lagi.', en: 'I was furious because the bus was late again.', ja: 'バスがまた遅れたので、頭にきました。' }),
  I('L-2072', 'patah hati', 'hati', 'hati', 'sad', { en: 'heartbroken; discouraged', ja: '失恋した・がっかりした' }, { en: 'a heart broken in two (an injury)', ja: '心臓が折れた（けが）' },
    { ms: 'Dia patah hati kerana tidak dapat kerja itu.', en: 'He was crushed because he didn’t get the job.', ja: 'その仕事に就けなくて、彼はひどく落ち込みました。' },
    { en: 'Not only love: any big disappointment that makes you lose heart.', ja: '失恋だけでなく、やる気をなくすほどの大きな失望にも使います。' }),
  I('L-2073', 'berat hati', 'hati', 'hati', 'reluctant', { en: 'reluctant (not having the heart to)', ja: '気が進まない・気が重い' }, { en: 'a heavy heart (it weighs a lot)', ja: '重さのある心臓' },
    { ms: 'Ibu berat hati hendak menjual rumah lama kami.', en: 'Mum is reluctant to sell our old house.', ja: '母は古い家を売るのに気が進みません。' }),
  I('L-0963', 'sakit hati', 'hati', 'hati', 'hurt', { en: 'hurt and annoyed', ja: '腹が立つ・心が傷つく' }, { en: 'a liver illness', ja: '肝臓の病気' },
    { ms: 'Saya sakit hati kerana dia ketawa pada saya.', en: 'I was hurt and annoyed because he laughed at me.', ja: '笑われて、腹が立ちました。' },
    { en: '«hati» is also the liver: «sakit hati» can be literal at the clinic, so the sentence tells you which.', ja: '«hati» は肝臓でもあるので、病院では文字どおりの意味のこともあります。文で判断します。' }),
  I('L-0958', 'buah hati', 'hati', 'hati', 'dear', { en: 'darling, sweetheart (often your child)', ja: '最愛の人・いとしい子' }, { en: 'a heart-shaped fruit', ja: 'ハートの形の果物' },
    { ms: 'Anak itu buah hati ibu dan bapa.', en: 'That child is the apple of his parents’ eye.', ja: 'その子は両親の最愛の子です。' }),
  I('L-2424', 'makan hati', 'hati', 'hati', 'sad', { en: 'deeply sad, suffering inside', ja: 'ひどく心を痛める・悩み苦しむ' }, { en: 'to eat liver', ja: 'レバーを食べる' },
    { ms: 'Ibu makan hati kerana anak dia tidak pernah telefon.', en: 'Mum is quietly heartbroken because her son never phones.', ja: '息子が一度も電話してこないので、母はひどく心を痛めています。' },
    { en: 'A sadness that goes on for a long time, often kept inside. Kamus Pelajar lists it.', ja: '長く続き、胸にしまい込む悲しみです（Kamus Pelajar に掲載）。' }),
  // ✋ tangan
  I('L-0957', 'panjang tangan', 'tangan', 'tangan', 'steal', { en: 'light-fingered, likely to steal', ja: '手癖が悪い' }, { en: 'having long arms', ja: '腕が長い' },
    { ms: 'Hati-hati dengan beg anda. Ada orang panjang tangan di pasar ini.', en: 'Mind your bag. There are thieves at this market.', ja: 'かばんに気をつけて。この市場には手癖の悪い人がいます。' },
    { en: 'Japanese 手が長い means the same, so this one is easy to remember.', ja: '日本語の「手が長い」と同じ意味です。' }),
  I('L-0959', 'buah tangan', 'tangan', 'tangan', 'gift', { en: 'a gift you bring when visiting', ja: '手土産' }, { en: 'fruit you hold in your hand', ja: '手に持った果物' },
    { ms: 'Saya bawa buah tangan dari Jepun untuk kawan saya.', en: 'I brought a gift from Japan for my friend.', ja: '友達に日本からお土産を持ってきました。' }),
  I('L-2074', 'tangan kanan', 'tangan', 'tangan', 'helper', { en: 'right-hand person, chief helper', ja: '右腕（一番頼りになる助手）' }, { en: 'the hand you eat with', ja: '食べるほうの手' },
    { ms: 'Dia ialah tangan kanan pengurus kami.', en: 'She is our manager’s right-hand woman.', ja: '彼女はマネージャーの右腕です。' }),
  I('L-2075', 'campur tangan', 'tangan', 'tangan', 'meddle', { en: 'to interfere, get involved (in other people\'s affairs)', ja: '口出しする・干渉する' }, { en: 'to mix with your hands', ja: '手で混ぜる' },
    { ms: 'Jangan campur tangan dalam masalah keluarga orang.', en: 'Don’t interfere in other people’s family problems.', ja: 'よその家族の問題に口出ししないで。' }),
  I('L-2076', 'lepas tangan', 'tangan', 'tangan', 'noresp', { en: 'to wash your hands of it, take no responsibility', ja: '手を引く・責任を持たない' }, { en: 'to let go of someone’s hand', ja: '手を放す' },
    { ms: 'Syarikat itu lepas tangan apabila barang kami rosak.', en: 'The company washed its hands of it when our goods were damaged.', ja: '品物が壊れたとき、その会社は責任を取りませんでした。' }),
  I('L-2077', 'tangan terbuka', 'tangan', 'tangan', 'welcome', { en: 'dengan tangan terbuka = with open arms', ja: 'dengan tangan terbuka＝快く・両手を広げて' }, { en: 'an open palm', ja: '開いた手のひら' },
    { ms: 'Keluarga itu menerima kami dengan tangan terbuka.', en: 'The family welcomed us with open arms.', ja: 'その家族は私たちを快く迎えてくれました。' },
    { en: 'Said with «dengan»: «menerima … dengan tangan terbuka». On its own it can also mean generous.', ja: '«dengan» と一緒に使います（menerima … dengan tangan terbuka）。単独では「気前がよい」の意味もあります。' }),
  I('L-2078', 'angkat tangan', 'tangan', 'tangan', 'giveup', { en: 'to give up, surrender (also: to raise your hand)', ja: '降参する・お手上げ（手を挙げる意味も）' }, { en: 'to lift something with your hands', ja: '手で物を持ち上げる' },
    { ms: 'Soalan ini terlalu susah. Saya angkat tangan!', en: 'This question is too hard. I give up!', ja: 'この問題は難しすぎます。お手上げです！' },
    { en: 'In class it is also just «raise your hand»; with a problem it means «I give up».', ja: '教室では文字どおり「手を挙げる」。難題の前では「お手上げ」。' }),
  I('L-0966', 'tangan kosong', 'tangan', 'tangan', 'empty', { en: 'empty-handed', ja: '手ぶら' }, { en: 'an empty glove', ja: '空っぽの手袋' },
    { ms: 'Jangan datang dengan tangan kosong.', en: 'Don’t come empty-handed.', ja: '手ぶらで来ないでね。' }),
  I('L-2425', 'tangan besi', 'tangan', 'tangan', 'harsh', { en: 'dengan tangan besi = with an iron fist (harsh rule)', ja: 'dengan tangan besi＝強権的に・容赦なく' }, { en: 'a hand made of iron (a robot hand)', ja: '鉄でできた手（ロボットの手）' },
    { ms: 'Dia uruskan syarikat itu dengan tangan besi. Semua staf takut.', en: 'He runs the company with an iron fist. All the staff are afraid.', ja: '彼は会社を強権的に動かしていて、社員はみな怖がっています。' },
    { en: 'English «an iron fist» is the same picture. Usually «dengan tangan besi».', ja: '英語の an iron fist と同じ発想です。ふつう «dengan tangan besi» の形で使います。' }),
  // 🦶 kaki
  I('L-0961', 'kaki bangku', 'kaki', 'kaki', 'badsport', { en: 'hopeless at football (or sport)', ja: 'サッカーが下手な人・運動音痴' }, { en: 'the leg of a stool', ja: '腰掛けの脚' },
    { ms: 'Saya kaki bangku. Saya tidak pandai main bola.', en: 'I’m hopeless at football. I can’t play well.', ja: '私は運動音痴です。サッカーが下手です。' }),
  I('L-2079', 'kaki ayam', 'kaki', 'kaki', 'barefoot', { en: 'barefoot', ja: 'はだし（で）' }, { en: 'a chicken’s foot', ja: '鶏の足' },
    { ms: 'Dia suka berjalan kaki ayam di pantai.', en: 'She likes walking barefoot on the beach.', ja: '彼女は浜辺をはだしで歩くのが好きです。' },
    { en: 'Kamus Dewan also has «berkaki ayam»: going without shoes.', ja: 'Kamus Dewan には «berkaki ayam»（靴をはかない）もあります。' }),
  I('L-2080', 'ringan kaki', 'kaki', 'kaki', 'visit', { en: 'fond of visiting, always out and about', ja: '出歩くのが好きな・腰が軽い' }, { en: 'light feet (good at dancing)', ja: '軽い足（踊りがうまい）' },
    { ms: 'Ibu saya ringan kaki. Dia selalu pergi ke rumah kawan.', en: 'My mother loves visiting. She is always off to a friend’s house.', ja: '母は出歩くのが好きで、いつも友達の家に行っています。' }),
  I('L-2081', 'goyang kaki', 'kaki', 'kaki', 'idle', { en: 'to take it easy, live without having to work', ja: '働かずにのんびり暮らす' }, { en: 'to shake your leg (nervously)', ja: '貧乏ゆすりをする' },
    { ms: 'Dia sudah ada banyak duit, jadi dia boleh goyang kaki sahaja.', en: 'He has plenty of money now, so he can just sit back and relax.', ja: '彼はもうお金がたくさんあるので、働かずにのんびりできます。' }),
  I('L-2082', 'kaki bola', 'kaki', 'kaki', 'fan', { en: 'football fan', ja: 'サッカー好き（kaki＝〜好き）' }, { en: 'a footballer’s leg', ja: 'サッカー選手の脚' },
    { ms: 'Ayah saya kaki bola. Dia tengok bola setiap malam.', en: 'My father is a football fan. He watches football every night.', ja: '父はサッカー好きで、毎晩サッカーを見ます。' },
    { en: '«kaki» + a hobby = a fan of it. Careful: «kaki bangku» is the opposite, someone hopeless at football.', ja: '«kaki»＋趣味＝それが好きな人。«kaki bangku» は逆で、サッカーが下手な人です。' }),
  I('L-2417', 'kaki judi', 'kaki', 'kaki', 'gamble', { en: 'a gambler (fond of gambling)', ja: 'ギャンブル好き（の人）' }, { en: 'the leg of a gambling table', ja: '賭博台の脚' },
    { ms: 'Dia kaki judi. Semua gaji dia habis setiap bulan.', en: 'He’s a gambler. His whole salary is gone every month.', ja: '彼はギャンブル好きで、毎月給料が全部なくなります。' },
    { en: 'Like «kaki bola»: «kaki» + a pastime = someone fond of it. With a vice it is a criticism.', ja: '«kaki bola» と同じく «kaki»＋趣味＝それが好きな人。悪い習慣なら非難の言葉になります。' }),
  I('L-2418', 'kaki botol', 'kaki', 'kaki', 'drink', { en: 'a heavy drinker (of alcohol)', ja: '大酒飲み・酒好き' }, { en: 'the bottom of a bottle', ja: '瓶の底' },
    { ms: 'Dulu dia kaki botol, tetapi sekarang dia minum air sahaja.', en: 'He used to be a heavy drinker, but now he only drinks water.', ja: '昔は大酒飲みでしたが、今は水しか飲みません。' }),
  // 👁️ mata
  I('L-0962', 'mata duitan', 'mata', 'mata', 'money', { en: 'money-minded, greedy for money', ja: '金に目がない' }, { en: 'eyes shaped like coins', ja: 'お金の形の目' },
    { ms: 'Orang itu mata duitan. Dia hanya fikir tentang duit.', en: 'That person is greedy for money. He only thinks about money.', ja: 'あの人は金に目がない。お金のことしか考えていません。' }),
  I('L-2083', 'cahaya mata', 'mata', 'mata', 'child', { en: 'a child (also: darling)', ja: '（自分の）子ども・愛しい人' }, { en: 'light shining in the eyes', ja: '目の光' },
    { ms: 'Tahniah! Mereka baru dapat cahaya mata.', en: 'Congratulations! They’ve just had a baby.', ja: 'おめでとう！二人に赤ちゃんが生まれました。' },
    { en: 'The usual way to announce a birth: «dapat cahaya mata».', ja: '出産を伝えるときの決まった言い方です（dapat cahaya mata）。' }),
  I('L-2084', 'rambang mata', 'mata', 'mata', 'choose', { en: 'spoilt for choice, unable to choose', ja: '目移りする' }, { en: 'eyes looking two ways', ja: 'やぶにらみの目' },
    { ms: 'Banyak sangat kuih di pasar. Saya rambang mata!', en: 'There are so many cakes at the market. I can’t choose!', ja: '市場にお菓子がたくさんあって、目移りします！' },
    { en: 'Kamus Dewan’s first sense is «mata keranjang» (a womaniser), so use it for shopping and food, not about people.', ja: 'Kamus Dewan の第一義は «mata keranjang»（浮気っぽい）なので、買い物や食べ物について使い、人には使わないほうが無難です。' }),
  I('L-2085', 'putih mata', 'mata', 'mata', 'miss', { en: 'left with nothing, missing out (and feeling ashamed)', ja: '機会を逃して何も得られない・恥をかく' }, { en: 'the white of the eye', ja: '白目' },
    { ms: 'Kalau kita lambat, kita akan putih mata. Tiket sudah habis.', en: 'If we’re late we’ll miss out. The tickets will be gone.', ja: '遅れたら何も手に入りません。チケットは売り切れです。' }),
  I('L-2419', 'mata air', 'mata', 'mata', 'dear', { en: 'sweetheart (casual speech)', ja: '恋人（くだけた言い方）' }, { en: 'water from your eyes (tears)', ja: '目から出る水（涙）' },
    { ms: 'Siapa perempuan itu? Dia mata air awak, ya?', en: 'Who’s that girl? Is she your sweetheart?', ja: 'あの女の人は誰？あなたの恋人でしょ？' },
    { en: 'Casual speech (Kamus Dewan marks it bp). Its first meaning is a spring, where water comes out of the ground. Tears are «air mata», the other way round.', ja: 'くだけた言い方です（Kamus Dewan では bp）。第一義は「泉」。涙は語順が逆の «air mata» です。' }),
  I('L-2420', 'gelap mata', 'mata', 'mata', 'angry', { en: 'blind with rage, losing control', ja: '（怒りなどで）理性を失う・かっとなる' }, { en: 'dark eyes (the colour)', ja: '黒い目（目の色）' },
    { ms: 'Dia gelap mata sampai pukul pintu kereta itu.', en: 'He was so angry he lost control and hit the car door.', ja: '彼はかっとなって、車のドアをたたいてしまいました。' },
    { en: 'Kamus Dewan also gives it for feeling faint; the sentence tells you which.', ja: 'Kamus Dewan には「めまいがする」の意味もあります。文で判断します。' }),
  // 👄 mulut
  I('L-0960', 'mulut murai', 'mulut', 'mulut', 'talk', { en: 'chatterbox', ja: 'おしゃべりな人' }, { en: 'a magpie-robin’s beak', ja: 'シキチョウのくちばし' },
    { ms: 'Adik saya mulut murai. Dia bercakap dari pagi sampai malam.', en: 'My little sister is a chatterbox. She talks from morning till night.', ja: '妹はおしゃべりです。朝から晩まで話しています。' }),
  I('L-2086', 'mulut manis', 'mulut', 'mulut', 'polite', { en: 'gentle and pleasant in speech', ja: '言葉遣いが優しい・物腰が柔らかい' }, { en: 'a mouth that tastes sweet', ja: '甘い味の口' },
    { ms: 'Pekerja kedai itu mulut manis, jadi ramai orang suka membeli di situ.', en: 'The shop assistant speaks so nicely that lots of people like buying there.', ja: 'あの店員は言葉遣いが優しいので、そこで買う人が多いです。' }),
  I('L-2087', 'berat mulut', 'mulut', 'mulut', 'quiet', { en: 'quiet, not very talkative', ja: '口が重い・無口な' }, { en: 'a heavy jaw', ja: '重いあご' },
    { ms: 'Dia berat mulut, tetapi dia sangat baik.', en: 'He doesn’t say much, but he is very nice.', ja: '彼は無口ですが、とてもいい人です。' },
    { en: 'Japanese 口が重い is the same picture.', ja: '日本語の「口が重い」と同じ発想です。' }),
  I('L-2088', 'ringan mulut', 'mulut', 'mulut', 'talk', { en: 'friendly and chatty', ja: '気さくでよくしゃべる' }, { en: 'a mouth that weighs little', ja: '軽い口（重さ）' },
    { ms: 'Mak cik itu ringan mulut. Dia suka berbual dengan semua orang.', en: 'That auntie is friendly and chatty. She loves talking with everyone.', ja: 'あのおばさんは気さくで、誰とでもおしゃべりします。' },
    { en: 'Careful: Japanese 口が軽い means «can’t keep a secret». In Malay that is «mulut tempayan»; «ringan mulut» is friendly.', ja: '注意：日本語の「口が軽い」は «mulut tempayan»。«ringan mulut» は「気さく」というよい意味です。' }),
  I('L-2089', 'mulut tempayan', 'mulut', 'mulut', 'secret', { en: 'can\'t keep a secret', ja: '口が軽い・秘密を守れない' }, { en: 'the wide mouth of a water jar', ja: '水がめの広い口' },
    { ms: 'Jangan beritahu dia. Dia mulut tempayan.', en: 'Don’t tell her. She can’t keep a secret.', ja: '彼女には言わないで。口が軽いから。' },
    { en: 'A «tempayan» is a big water jar with a wide mouth: whatever goes in comes out.', ja: '«tempayan» は口の広い大きな水がめ。入れたものがすぐ出てしまう、という絵です。' }),
  I('L-2421', 'buah mulut', 'mulut', 'mulut', 'gossip', { en: 'the talk of the town (what everyone is talking about)', ja: 'うわさの種・評判の的' }, { en: 'fruit in your mouth', ja: '口の中の果物' },
    { ms: 'Cerita itu menjadi buah mulut orang kampung.', en: 'That story became the talk of the village.', ja: 'その話は村じゅうのうわさになりました。' },
    { en: 'Usually «menjadi buah mulut (orang)». Kamus Dewan gives «buah bibir» as the same.', ja: 'ふつう «menjadi buah mulut (orang)» の形。Kamus Dewan では «buah bibir» と同じ意味です。' }),
  // 🧠 kepala
  I('L-0954', 'kepala batu', 'kepala', 'kepala', 'stubborn', { en: 'stubborn (person)', ja: '頑固（な人）' }, { en: 'a head made of stone', ja: '石でできた頭' },
    { ms: 'Abang kepala batu. Dia tidak mahu dengar cakap ibu.', en: 'My older brother is stubborn. He won’t listen to Mum.', ja: '兄は頑固で、母の言うことを聞きません。' }),
  I('L-2090', 'keras kepala', 'kepala', 'kepala', 'stubborn', { en: 'stubborn, won\'t give in', ja: '頑固な・強情な' }, { en: 'a hard skull', ja: '硬い頭蓋骨' },
    { ms: 'Adik keras kepala. Dia tidak mahu makan sayur.', en: 'My little brother is stubborn. He won’t eat vegetables.', ja: '弟は強情で、野菜を食べようとしません。' }),
  I('L-0955', 'besar kepala', 'kepala', 'kepala', 'proud', { en: 'big-headed, arrogant', ja: '思い上がった・天狗になった' }, { en: 'having a big head (size)', ja: '頭が大きい（サイズ）' },
    { ms: 'Selepas dia jadi pengurus, dia jadi besar kepala.', en: 'After he became manager, he got big-headed.', ja: 'マネージャーになってから、彼は天狗になりました。' }),
  I('L-2091', 'ringan kepala', 'kepala', 'kepala', 'quick', { en: 'quick to understand what is taught', ja: '飲み込みが早い' }, { en: 'a light head (dizzy)', ja: '頭がふらふらする' },
    { ms: 'Pelajar itu ringan kepala. Dia cepat faham.', en: 'That student is a quick learner. He understands fast.', ja: 'あの学生は飲み込みが早く、すぐ理解します。' },
    { en: 'Not English «light-headed» (dizzy): «ringan kepala» is praise.', ja: '英語の light-headed（めまい）とは違い、ほめ言葉です。' }),
  I('L-2422', 'berat kepala', 'kepala', 'kepala', 'slow', { en: 'slow to understand', ja: '飲み込みが遅い・物分かりが悪い' }, { en: 'a head that weighs a lot', ja: '重量のある頭' },
    { ms: 'Saya berat kepala. Saya perlu belajar lebih lama daripada kawan-kawan.', en: 'I’m a slow learner. I need to study longer than my friends.', ja: '私は飲み込みが遅いので、友達より長く勉強しなければなりません。' },
    { en: 'The opposite of «ringan kepala». Kamus Dewan also lists worried and a headache, so the sentence decides.', ja: '«ringan kepala» の反対。Kamus Dewan には「悩んでいる」「頭痛」の意味もあるので、文で判断します。' }),
  I('L-2423', 'kepala udang', 'kepala', 'kepala', 'slow', { en: 'very foolish (an insult)', ja: 'とても愚かな（悪口）' }, { en: 'a prawn’s head', ja: 'エビの頭' },
    { ms: 'Jangan panggil adik kepala udang. Itu tidak baik.', en: 'Don’t call your little brother an idiot. That’s not nice.', ja: '弟を「ばか」と呼ばないで。よくないよ。' },
    { en: 'Rude: learn to recognise it, and don’t say it to anyone.', ja: '失礼な言葉です。聞いてわかれば十分で、人には使わないでください。' }),
  // 🦴 tulang · darah · muka
  I('L-0956', 'ringan tulang', 'lain', 'tulang', 'help', { en: 'hard-working, always ready to help', ja: '働き者・まめな' }, { en: 'having light bones', ja: '骨が軽い' },
    { ms: 'Adik ringan tulang. Dia selalu menolong ibu di dapur.', en: 'My little sister is hard-working. She always helps Mum in the kitchen.', ja: '妹は働き者で、いつも台所で母を手伝います。' }),
  I('L-2092', 'curi tulang', 'lain', 'tulang', 'idle', { en: 'to skive, avoid work when no one is watching', ja: '（人目を盗んで）怠ける・サボる' }, { en: 'to steal a bone', ja: '骨を盗む' },
    { ms: 'Kalau bos tiada, dia suka curi tulang.', en: 'When the boss isn’t there, he likes to skive off.', ja: '上司がいないと、彼はすぐサボります。' },
    { en: 'Kamus Dewan lists it as «mencuri tulang»; «curi tulang» is how people say it.', ja: 'Kamus Dewan の見出しは «mencuri tulang»。普段は «curi tulang» と言います。' }),
  I('L-2093', 'naik darah', 'lain', 'darah', 'angry', { en: 'to get angry', ja: '怒る・頭に血がのぼる' }, { en: 'blood pressure going up', ja: '血圧が上がる' },
    { ms: 'Ayah naik darah kerana saya pulang lewat.', en: 'Dad got angry because I came home late.', ja: '帰りが遅くて、父は怒りました。' },
    { en: 'Japanese 頭に血がのぼる is the same picture.', ja: '日本語の「頭に血がのぼる」と同じ発想です。' }),
  I('L-2094', 'darah daging', 'lain', 'darah', 'child', { en: 'your own flesh and blood (your child, your family)', ja: '血を分けた肉親（子ども・身内）' }, { en: 'blood and meat (food)', ja: '血と肉（食べ物）' },
    { ms: 'Dia anak saya, darah daging saya sendiri.', en: 'He is my son, my own flesh and blood.', ja: '彼は私の息子、血を分けた子です。' }),
  I('L-0965', 'air muka', 'lain', 'muka', 'face', { en: 'face (pride)', ja: '面目' }, { en: 'water on your face', ja: '顔の水' },
    { ms: 'Jaga air muka keluarga kita.', en: 'Protect our family’s good name.', ja: '家族の面目を保ちなさい。' },
    { en: '«jaga air muka» = to save face. «air muka» alone can also be the look on your face.', ja: '«jaga air muka»＝面子を保つ。«air muka» だけで「顔色・表情」の意味もあります。' }),
  I('L-2095', 'tebal muka', 'lain', 'muka', 'shameless', { en: 'shameless, thick-skinned', ja: '厚かましい・面の皮が厚い' }, { en: 'a thick face (size)', ja: '分厚い顔' },
    { ms: 'Dia tebal muka. Dia minta duit lagi.', en: 'He has no shame. He’s asking for money again.', ja: '彼は厚かましい。またお金をせびっています。' },
    { en: 'Japanese 面の皮が厚い is the same picture.', ja: '日本語の「面の皮が厚い」と同じ発想です。' }),
];

export const idiomsOf = (set: SimpulanSet): Idiom[] => IDIOMS.filter((x) => x.set === set);
export const SIMPULAN_JA_REVIEW = 'pending';

export type SimpulanDir = 'meaning' | 'pick' | 'use' | 'body';
export interface SimpulanQuestion {
  set: SimpulanSet;
  dir: SimpulanDir;
  idiom: Idiom;
  /** meaning: the meanings (the right one, the literal trap, two others); pick / use: idioms (Malay); body: body words. */
  options: string[];
  /** For meaning questions the options are meaning keys: 'm:<id>' or 'lit:<id>' (the view shows the text in the interface language). */
  answer: number;
  /** For a «use» question, the example with the idiom blanked. */
  blank?: string;
  /** For a «body» question, the idiom with its body word blanked. */
  frame?: string;
}

const shuffled = <T,>(xs: T[], rnd: () => number): T[] => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Distractor idioms for x: a different meaning group, the same set first, then any set. */
export function others(x: Idiom, n: number, rnd: () => number): Idiom[] {
  const ok = (y: Idiom) => y.id !== x.id && y.tag !== x.tag;
  const same = shuffled(IDIOMS.filter((y) => y.set === x.set && ok(y)), rnd);
  const rest = shuffled(IDIOMS.filter((y) => y.set !== x.set && ok(y)), rnd);
  const out: Idiom[] = [];
  for (const y of [...same, ...rest]) {
    if (out.length >= n) break;
    if (!out.some((z) => z.tag === y.tag)) out.push(y);
  }
  return out;
}

export const BLANK = '_____';
/** The example with the idiom replaced by a blank (the idiom appears once in its example). */
export const blankOf = (x: Idiom): string => x.example.ms.replace(x.ms, BLANK);
/** The idiom with its body word replaced by a blank. */
export const frameOf = (x: Idiom): string => x.ms.split(' ').map((w) => (w === x.body ? BLANK : w)).join(' ');

export function question(x: Idiom, dir: SimpulanDir, rnd: () => number = Math.random): SimpulanQuestion {
  if (dir === 'body' && !BODY_WORDS.includes(x.body)) dir = 'meaning';
  if (dir === 'meaning') {
    const keys = shuffled([`m:${x.id}`, `lit:${x.id}`, ...others(x, 2, rnd).map((y) => `m:${y.id}`)], rnd);
    return { set: x.set, dir, idiom: x, options: keys, answer: keys.indexOf(`m:${x.id}`) };
  }
  if (dir === 'body') {
    const wrong = shuffled(BODY_WORDS.filter((w) => w !== x.body), rnd).slice(0, 3);
    const opts = shuffled([x.body, ...wrong], rnd);
    return { set: x.set, dir, idiom: x, options: opts, answer: opts.indexOf(x.body), frame: frameOf(x) };
  }
  const opts = shuffled([x.ms, ...others(x, 3, rnd).map((y) => y.ms)], rnd);
  return { set: x.set, dir, idiom: x, options: opts, answer: opts.indexOf(x.ms), blank: dir === 'use' ? blankOf(x) : undefined };
}

/** A round: eight questions on one set (every idiom at least once where the set has eight or fewer), mixed directions. */
export const ROUND_DIRS: SimpulanDir[] = ['meaning', 'use', 'pick', 'body', 'use', 'meaning', 'pick', 'use'];
export function simpulanRound(set: SimpulanSet, rnd: () => number = Math.random): SimpulanQuestion[] {
  const pool = idiomsOf(set);
  const order: Idiom[] = [];
  while (order.length < ROUND_DIRS.length) order.push(...shuffled(pool, rnd));
  return ROUND_DIRS.map((d, i) => question(order[i], d, rnd));
}

/** The text of a meaning key ('m:<id>' or 'lit:<id>') in the interface language. */
export function meaningText(key: string, lang: 'en' | 'ja' | string): string {
  const [kind, id] = key.split(':');
  const x = IDIOMS.find((y) => y.id === id)!;
  const two = kind === 'lit' ? x.literal : x.meaning;
  return lang === 'ja' ? two.ja : two.en;
}

/** Every Malay string the trainer shows (for the guard in tests). */
export const simpulanStrings = (): string[] => IDIOMS.flatMap((x) => [x.ms, x.example.ms, blankOf(x).replace(BLANK, ''), frameOf(x).replace(BLANK, '')]);
