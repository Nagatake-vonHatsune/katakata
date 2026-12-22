// Kata Majmuk (Lanjutan): common Malay compound words (two words that make one meaning: bilik air, kapal terbang, ibu bapa,
// terima kasih) in seven sets, and an eighth set on how they are spelt: written apart or joined, with affixes, and doubled.
// Pure data and generators (no DOM), so every string is unit-tested (tests/unit/majmuk.test.ts): each compound is a live ledger
// row and its meaning is that row's Meaning, one of its «; » parts or a sense gloss (the card-gloss rule); every word of every
// Malay sentence is a live ledger form or a standard affixed form of one (tools/tahap3-words.mjs, as Tahap 3), and every
// spelling answer is built from a compound row by the rules below.
//
// Sam, 22 Dec 2026: «Also build a kata majmuk lesson with a thorough coverage for common ones». The spelling rules follow
// Tatabahasa Dewan (Edisi Ketiga) and DBP's Pedoman Umum Ejaan: a compound is written as two words (kapal terbang); a short
// list that is fully established (kata majmuk mantap) is written as one word (kerjasama, tandatangan, beritahu, setiausaha);
// a compound that takes a prefix or a suffix alone stays apart (berterima kasih, mengambil alih, dikenal pasti); one that takes
// a prefix and a suffix together is joined (pengambilalihan, menitikberatkan, menaiktarafkan); doubling doubles the first word
// only (kapal-kapal terbang), but a joined compound doubles whole (jawatankuasa-jawatankuasa); no doubling after a number,
// «banyak» or «semua» (as Jangan Silap! › Kata Ganda). New rows (34: L-2426 to L-2451 but L-2437, and L-2455 to L-2463) are
// Draft with «KD4 check» open; «mata air» uses the simpulan bahasa row L-2419 («a spring» is one of its parts).
//
// The Japanese is a draft until native review (ja_review: pending). Practice only: nothing is written.

export type MajmukSet = 'rumah' | 'bandar' | 'barang' | 'orang' | 'alam' | 'kerja' | 'rapat' | 'eja';
export const MAJMUK_SETS: MajmukSet[] = ['rumah', 'bandar', 'barang', 'orang', 'alam', 'kerja', 'rapat', 'eja'];
/** The sets of words (the eighth, «eja», is the spelling rules). */
export const WORD_SETS: Exclude<MajmukSet, 'eja'>[] = ['rumah', 'bandar', 'barang', 'orang', 'alam', 'kerja', 'rapat'];
export const SET_EMOJI: Record<MajmukSet, string> = { rumah: '🏠', bandar: '🏙️', barang: '🧳', orang: '👨‍👩‍👧', alam: '💧', kerja: '🤝', rapat: '🔗', eja: '✍️' };
/** Set names in Malay (shown as the title) with their meaning in en / ja. */
export const SET_MS: Record<MajmukSet, string> = {
  rumah: 'Di rumah', bandar: 'Di bandar', barang: 'Barang dan perjalanan', orang: 'Orang dan keluarga', alam: 'Air, hari dan badan',
  kerja: 'Kata kerja majmuk', rapat: 'Ditulis rapat', eja: 'Ejaan kata majmuk',
};
export const SET_GLOSS: Record<MajmukSet, Two> = {
  rumah: { en: 'At home', ja: '家の中' },
  bandar: { en: 'In town', ja: '町で' },
  barang: { en: 'Things and travel', ja: '持ち物と移動' },
  orang: { en: 'People and family', ja: '人と家族' },
  alam: { en: 'Water, days and the body', ja: '水・日・体' },
  kerja: { en: 'Compound verbs and set pairs', ja: '複合動詞と決まった組み合わせ' },
  rapat: { en: 'Written as one word', ja: '一語で書く複合語' },
  eja: { en: 'Spelling: apart or joined, affixes, doubling', ja: 'つづり：離すか続けるか・接辞・重複' },
};

export const BLANK = '_____';
export interface Two { en: string; ja: string }
export interface Majmuk {
  /** Ledger row. */
  id: string;
  ms: string;
  set: Exclude<MajmukSet, 'eja'>;
  /** Written as one word (kata majmuk mantap); its parts are given in `parts`. */
  joined?: boolean;
  /** The words it is made of (for a joined word, the two words it was built from). */
  parts: string[];
  /** The ledger row's Meaning, one of its «; » parts, or one of its sense glosses (EN and JA). */
  meaning: Two;
  example: { ms: string; en: string; ja: string };
  note?: Two;
}

const M = (id: string, ms: string, set: Majmuk['set'], meaning: Two, example: Majmuk['example'], note?: Two, joinedParts?: string[]): Majmuk => ({
  id, ms, set, meaning, example, note, joined: joinedParts ? true : undefined, parts: joinedParts ?? ms.split(' '),
});

export const MAJMUK: Majmuk[] = [
  // 🏠 Di rumah
  M('L-0555', 'bilik air', 'rumah', { en: 'bathroom', ja: '浴室・トイレ・バスルーム' },
    { ms: 'Maaf, di mana bilik air?', en: 'Excuse me, where is the bathroom?', ja: 'すみません、トイレはどこですか。' },
    { en: 'The first word is the main thing: «bilik air» is a kind of room (bilik), the one with water (air).', ja: '最初の語が中心です：«bilik air» は部屋（bilik）の一種で、水（air）のある部屋です。' }),
  M('L-2455', 'bilik tidur', 'rumah', { en: 'bedroom', ja: '寝室' },
    { ms: 'Rumah kami ada tiga bilik tidur.', en: 'Our house has three bedrooms.', ja: '私たちの家には寝室が三つあります。' }),
  M('L-0564', 'ruang tamu', 'rumah', { en: 'living room', ja: 'リビング・客間' },
    { ms: 'Kami menonton televisyen di ruang tamu.', en: 'We watch television in the living room.', ja: '私たちはリビングでテレビを見ます。' }),
  M('L-0457', 'peti sejuk', 'rumah', { en: 'fridge', ja: '冷蔵庫' },
    { ms: 'Susu ada di dalam peti sejuk.', en: 'The milk is in the fridge.', ja: '牛乳は冷蔵庫の中にあります。' },
    { en: 'A «peti» is a box: a cold box. Many people just say «peti ais».', ja: '«peti» は箱：冷たい箱です。«peti ais» と言う人も多いです。' }),
  M('L-2456', 'mesin basuh', 'rumah', { en: 'washing machine', ja: '洗濯機' },
    { ms: 'Mesin basuh kami rosak lagi.', en: 'Our washing machine is broken again.', ja: 'うちの洗濯機がまた壊れました。' }),
  M('L-2457', 'kipas angin', 'rumah', { en: 'electric fan', ja: '扇風機' },
    { ms: 'Panasnya! Tolong pasang kipas angin.', en: 'It’s so hot! Please switch on the fan.', ja: '暑い！扇風機をつけてください。' },
    { en: 'In speech often just «kipas».', ja: '話し言葉では «kipas» だけのことが多いです。' }),
  M('L-0554', 'jam loceng', 'rumah', { en: 'alarm clock', ja: '目覚まし時計' },
    { ms: 'Saya pasang jam loceng pukul enam.', en: 'I put the alarm clock on for six o’clock.', ja: '目覚まし時計を六時にセットします。' }),
  M('L-2458', 'anak tangga', 'rumah', { en: 'step (of a staircase)', ja: '階段の段' },
    { ms: 'Hati-hati, anak tangga ini licin.', en: 'Careful, this step is slippery.', ja: '気をつけて、この段はすべります。' },
    { en: '«anak» in a compound can be a small part of something: «anak tangga» is one step of the stairs, not a child.', ja: '複合語の «anak» は「小さな部分」を表すことがあります：«anak tangga» は階段の一段で、子どもではありません。' }),
  // 🏙️ Di bandar
  M('L-2407', 'jalan raya', 'bandar', { en: 'road, main road', ja: '道路・幹線道路' },
    { ms: 'Jangan main di tepi jalan raya.', en: 'Don’t play beside the main road.', ja: '大通りのそばで遊ばないで。' }),
  M('L-2459', 'balai polis', 'bandar', { en: 'police station', ja: '警察署' },
    { ms: 'Dia pergi ke balai polis kerana beg dia hilang.', en: 'She went to the police station because her bag was lost.', ja: 'かばんをなくしたので、彼女は警察署に行きました。' },
    { en: '«balai» is a hall or public building: «balai polis», «balai raya» (community hall).', ja: '«balai» は公共の建物：«balai polis»、«balai raya»（公民館）。' }),
  M('L-0425', 'pejabat pos', 'bandar', { en: 'post office', ja: '郵便局' },
    { ms: 'Saya mahu hantar surat di pejabat pos.', en: 'I want to send a letter at the post office.', ja: '郵便局で手紙を出したいです。' }),
  M('L-1637', 'pasar raya', 'bandar', { en: 'supermarket', ja: 'スーパーマーケット' },
    { ms: 'Ibu beli sayur di pasar raya.', en: 'Mum buys vegetables at the supermarket.', ja: '母はスーパーで野菜を買います。' },
    { en: '«raya» makes it big or main: «pasar raya» (big market), «jalan raya» (main road), «hari raya» (the big day).', ja: '«raya» は「大きい・主な」：«pasar raya»（大きな市場）、«jalan raya»（大通り）、«hari raya»（大きな日）。' }),
  M('L-0616', 'stesen minyak', 'bandar', { en: 'Petrol station', ja: 'ガソリンスタンド' },
    { ms: 'Kita perlu berhenti di stesen minyak.', en: 'We need to stop at the petrol station.', ja: 'ガソリンスタンドに寄らないといけません。' }),
  M('L-0493', 'tempat letak kereta', 'bandar', { en: 'car park', ja: '駐車場' },
    { ms: 'Tempat letak kereta itu sudah penuh.', en: 'That car park is already full.', ja: 'その駐車場はもう満車です。' },
    { en: 'Three words, one thing: a place (tempat) to put (letak) cars (kereta).', ja: '三語で一つの物：車（kereta）を置く（letak）場所（tempat）。' }),
  M('L-0328', 'lampu isyarat', 'bandar', { en: 'traffic light', ja: '信号' },
    { ms: 'Belok kiri di lampu isyarat.', en: 'Turn left at the traffic lights.', ja: '信号を左に曲がってください。' }),
  M('L-2460', 'kedai makan', 'bandar', { en: 'eatery, small restaurant', ja: '食堂・飲食店' },
    { ms: 'Ada kedai makan yang sedap di sebelah pejabat.', en: 'There’s a good eatery next to the office.', ja: '会社の隣においしい食堂があります。' }),
  M('L-2461', 'kaki lima', 'bandar', { en: 'covered walkway in front of shops (five-foot way)', ja: '店の前の屋根付き歩道' },
    { ms: 'Kami berjalan di kaki lima kerana hujan.', en: 'We walked along the five-foot way because it was raining.', ja: '雨だったので、店の前の屋根付き歩道を歩きました。' },
    { en: 'Not a body word: the old covered walkway, five feet wide, in front of shophouses.', ja: '体の言葉ではありません：ショップハウスの前の幅五フィートの屋根付き歩道です。' }),
  M('L-1469', 'pusat beli-belah', 'bandar', { en: 'shopping mall', ja: 'ショッピングモール' },
    { ms: 'Pusat beli-belah itu dibuka pukul sepuluh.', en: 'The shopping mall opens at ten.', ja: 'そのショッピングモールは十時に開きます。' }),
  // 🧳 Barang dan perjalanan
  M('L-0449', 'kapal terbang', 'barang', { en: 'aeroplane', ja: '飛行機' },
    { ms: 'Kapal terbang ke Jepun bertolak pukul sepuluh malam.', en: 'The plane to Japan leaves at ten at night.', ja: '日本行きの飛行機は夜十時に出発します。' },
    { en: 'A ship (kapal) that flies (terbang). Where it lands is «lapangan terbang», the airport.', ja: '飛ぶ（terbang）船（kapal）。着く場所は «lapangan terbang»（空港）。' }),
  M('L-0340', 'kereta api', 'barang', { en: 'train', ja: '電車' },
    { ms: 'Saya naik kereta api ke tempat kerja.', en: 'I take the train to work.', ja: '電車で職場に行きます。' },
    { en: 'A «fire car» from the age of steam: the name stayed.', ja: '蒸気機関車の時代の「火の車」という名前が残りました。' }),
  M('L-0578', 'telefon bimbit', 'barang', { en: 'mobile phone', ja: '携帯電話' },
    { ms: 'Telefon bimbit saya tertinggal di rumah.', en: 'I left my mobile phone at home.', ja: '携帯電話を家に置き忘れました。' }),
  M('L-2462', 'jam tangan', 'barang', { en: 'wristwatch', ja: '腕時計' },
    { ms: 'Jam tangan ini hadiah daripada ayah.', en: 'This watch is a present from my father.', ja: 'この腕時計は父からのプレゼントです。' },
    { en: 'Order matters: «jam tangan» is a watch (a clock for the hand); «jam loceng» is an alarm clock.', ja: '語順が大事：«jam tangan» は腕時計、«jam loceng» は目覚まし時計。' }),
  M('L-0623', 'beg tangan', 'barang', { en: 'Handbag', ja: 'ハンドバッグ' },
    { ms: 'Dompet saya ada di dalam beg tangan.', en: 'My purse is in my handbag.', ja: '財布はハンドバッグの中にあります。' }),
  M('L-2463', 'alat tulis', 'barang', { en: 'stationery', ja: '文房具' },
    { ms: 'Kedai itu menjual buku dan alat tulis.', en: 'That shop sells books and stationery.', ja: 'その店は本と文房具を売っています。' }),
  M('L-0369', 'surat khabar', 'barang', { en: 'newspaper', ja: '新聞' },
    { ms: 'Ayah membaca surat khabar setiap pagi.', en: 'Dad reads the newspaper every morning.', ja: '父は毎朝新聞を読みます。' }),
  M('L-2426', 'wang tunai', 'barang', { en: 'cash', ja: '現金' },
    { ms: 'Kedai ini terima wang tunai sahaja.', en: 'This shop only takes cash.', ja: 'この店は現金しか使えません。' },
    { en: 'In speech people often say «duit» and «tunai» on its own: «bayar tunai».', ja: '話し言葉では «duit» や «tunai» だけもよく使います（bayar tunai）。' }),
  M('L-2427', 'kad pengenalan', 'barang', { en: 'identity card (IC)', ja: '身分証明書（IC）' },
    { ms: 'Sila tunjukkan kad pengenalan anda.', en: 'Please show your identity card.', ja: '身分証明書を見せてください。' },
    { en: 'Malaysians usually just say «IC».', ja: 'マレーシアでは普通 «IC» と言います。' }),
  M('L-2428', 'sapu tangan', 'barang', { en: 'handkerchief', ja: 'ハンカチ' },
    { ms: 'Saya selalu bawa sapu tangan dalam beg.', en: 'I always carry a handkerchief in my bag.', ja: 'いつもかばんにハンカチを入れています。' },
    { en: 'Something you wipe (sapu) your hands (tangan) with.', ja: '手（tangan）をふく（sapu）もの。' }),
  // 👨‍👩‍👧 Orang dan keluarga
  M('L-2429', 'ibu bapa', 'orang', { en: 'parents', ja: '両親' },
    { ms: 'Ibu bapa saya tinggal di Melaka.', en: 'My parents live in Melaka.', ja: '両親はマラッカに住んでいます。' },
    { en: 'A pair that makes one idea: mother + father = parents. «suami isteri» works the same way.', ja: '二つで一つの意味になる組：母＋父＝両親。«suami isteri» も同じです。' }),
  M('L-2430', 'suami isteri', 'orang', { en: 'husband and wife, a married couple', ja: '夫婦' },
    { ms: 'Mereka suami isteri. Mereka tinggal di Shah Alam.', en: 'They are husband and wife. They live in Shah Alam.', ja: '二人は夫婦です。シャー・アラムに住んでいます。' }),
  M('L-2431', 'anak lelaki', 'orang', { en: 'son', ja: '息子' },
    { ms: 'Anak lelaki saya berumur lima tahun.', en: 'My son is five years old.', ja: '息子は五歳です。' },
    { en: '«anak» is a child; the second word says which: «anak lelaki» (son), «anak perempuan» (daughter).', ja: '«anak» は子ども。二つ目の語で区別します：«anak lelaki»（息子）、«anak perempuan»（娘）。' }),
  M('L-2432', 'anak perempuan', 'orang', { en: 'daughter', ja: '娘' },
    { ms: 'Anak perempuan mereka belajar di Jepun.', en: 'Their daughter studies in Japan.', ja: '二人の娘は日本で勉強しています。' }),
  M('L-2433', 'guru besar', 'orang', { en: 'head teacher (of a primary school)', ja: '校長（小学校）' },
    { ms: 'Guru besar bercakap di depan semua pelajar.', en: 'The head teacher spoke in front of all the pupils.', ja: '校長先生が全校生徒の前で話しました。' },
    { en: 'A big (besar) teacher (guru), not a tall one. A secondary school’s head is a «pengetua».', ja: '体が大きい先生ではなく「一番上の先生」。中学・高校の校長は «pengetua»。' }),
  M('L-2434', 'orang ramai', 'orang', { en: 'the public', ja: '一般の人々・大勢の人' },
    { ms: 'Taman ini dibuka kepada orang ramai.', en: 'This park is open to the public.', ja: 'この公園は一般に開放されています。' },
    { en: 'On notices it means «the public», not just «many people».', ja: '掲示では「大勢の人」ではなく「一般の人々」の意味です。' }),
  M('L-0531', 'rakan sekerja', 'orang', { en: 'colleague', ja: '同僚' },
    { ms: 'Saya makan tengah hari dengan rakan sekerja.', en: 'I have lunch with my colleagues.', ja: '同僚と昼ごはんを食べます。' }),
  M('L-2435', 'tukang kebun', 'orang', { en: 'gardener', ja: '庭師' },
    { ms: 'Tukang kebun datang setiap hari Sabtu.', en: 'The gardener comes every Saturday.', ja: '庭師は毎週土曜日に来ます。' },
    { en: '«tukang» + a job is a worker: «tukang kebun» (gardener), «tukang masak» (cook), «tukang jahit» (tailor).', ja: '«tukang»＋仕事＝職人：«tukang kebun»（庭師）、«tukang masak»（料理人）、«tukang jahit»（仕立て屋）。' }),
  // 💧 Air, hari dan badan
  M('L-2436', 'air mata', 'alam', { en: 'tears', ja: '涙' },
    { ms: 'Dia menangis dan air mata jatuh ke pipi.', en: 'She cried and tears fell down her cheeks.', ja: '彼女は泣いて、涙がほおを伝いました。' },
    { en: 'Swap the words and the meaning changes: «air mata» = tears (water of the eye), «mata air» = a spring.', ja: '語を入れかえると意味が変わります：«air mata»＝涙（目の水）、«mata air»＝泉。' }),
  M('L-2419', 'mata air', 'alam', { en: 'a spring (where water comes out of the ground)', ja: '泉' },
    { ms: 'Air dari mata air ini sangat sejuk.', en: 'The water from this spring is very cold.', ja: 'この泉の水はとても冷たいです。' }),
  M('L-2438', 'air batu', 'alam', { en: 'ice', ja: '氷' },
    { ms: 'Saya mahu teh tarik dengan air batu.', en: 'I’d like teh tarik with ice.', ja: '氷入りのテ・タリッをください。' },
    { en: '«stone water»: ice. At a mamak stall «ais» is common too, as in «teh ais».', ja: '「石の水」＝氷。屋台では «teh ais» のように «ais» もよく使います。' }),
  M('L-2439', 'air terjun', 'alam', { en: 'waterfall', ja: '滝' },
    { ms: 'Kami mandi di air terjun pada hari Sabtu.', en: 'We swam at the waterfall on Saturday.', ja: '土曜日に滝で水浴びをしました。' }),
  M('L-2440', 'hari jadi', 'alam', { en: 'birthday', ja: '誕生日' },
    { ms: 'Selamat hari jadi! Ini hadiah untuk awak.', en: 'Happy birthday! This present is for you.', ja: 'お誕生日おめでとう！これはあなたへのプレゼントです。' }),
  M('L-0537', 'Hari Raya', 'alam', { en: 'Hari Raya (the festival at the end of Ramadan)', ja: 'ハリラヤ（断食明けの祭り）' },
    { ms: 'Kami balik kampung pada Hari Raya.', en: 'We go back to our home town for Hari Raya.', ja: 'ハリラヤには田舎に帰ります。' },
    { en: 'A festival name, so written with capitals: «Hari Raya».', ja: '祭りの名前なので大文字で書きます：«Hari Raya»。' }),
  M('L-2441', 'cuti umum', 'alam', { en: 'public holiday', ja: '祝日' },
    { ms: 'Esok cuti umum, jadi pejabat tutup.', en: 'Tomorrow is a public holiday, so the office is closed.', ja: '明日は祝日なので、会社は休みです。' }),
  M('L-2442', 'ibu jari', 'alam', { en: 'thumb', ja: '親指' },
    { ms: 'Sila letak ibu jari anda di sini.', en: 'Please put your thumb here.', ja: 'ここに親指を置いてください。' },
    { en: '«ibu» (mother) is the biggest one: «ibu jari» (thumb), «ibu kota» (capital city).', ja: '«ibu»（母）は「一番大きいもの」：«ibu jari»（親指）、«ibu kota»（首都）。' }),
  // 🤝 Kata kerja majmuk
  M('L-0016', 'terima kasih', 'kerja', { en: 'thank you', ja: 'ありがとう' },
    { ms: 'Terima kasih atas bantuan anda.', en: 'Thank you for your help.', ja: 'ご協力ありがとうございます。' },
    { en: 'With ber- it stays two words: «Saya berterima kasih …».', ja: 'ber- がついても二語のまま：«Saya berterima kasih …»。' }),
  M('L-2443', 'kemas kini', 'kerja', { en: 'to update; up to date', ja: '更新する・最新の' },
    { ms: 'Sila kemas kini alamat anda.', en: 'Please update your address.', ja: '住所を更新してください。' },
    { en: 'With meN- or di- it stays apart: «mengemas kini», «dikemas kini».', ja: 'meN- や di- がついても離して書きます：«mengemas kini»、«dikemas kini»。' }),
  M('L-2444', 'ambil alih', 'kerja', { en: 'to take over', ja: '引き継ぐ・乗っ取る' },
    { ms: 'Siapa akan ambil alih kerja dia?', en: 'Who will take over her work?', ja: '誰が彼女の仕事を引き継ぎますか。' },
    { en: '«mengambil alih» stays apart; with peN-…-an it joins: «pengambilalihan» (a takeover).', ja: '«mengambil alih» は離して書き、peN-…-an がつくと一語：«pengambilalihan»（買収）。' }),
  M('L-0813', 'kenal pasti', 'kerja', { en: 'To identify; to spot (issues)', ja: '特定する、見つける（問題点など）' },
    { ms: 'Kita perlu kenal pasti masalah itu dulu.', en: 'We need to identify the problem first.', ja: 'まずその問題を特定する必要があります。' }),
  M('L-2445', 'naik taraf', 'kerja', { en: 'to upgrade', ja: '格上げする・改良する' },
    { ms: 'Kami mahu naik taraf sistem komputer pejabat.', en: 'We want to upgrade the office computer system.', ja: '会社のコンピューターシステムを改良したいです。' },
    { en: '«dinaik taraf» (prefix only, apart) but «menaiktarafkan» (meN- and -kan together, joined).', ja: '«dinaik taraf»（接頭辞だけ：離す）、«menaiktarafkan»（meN- と -kan：続ける）。' }),
  M('L-2446', 'jual beli', 'kerja', { en: 'buying and selling, trade', ja: '売買' },
    { ms: 'Pasar ini tempat jual beli ikan.', en: 'This market is where fish is bought and sold.', ja: 'この市場は魚の売り買いをする所です。' }),
  M('L-2447', 'titik berat', 'kerja', { en: 'main emphasis', ja: '重点' },
    { ms: 'Syarikat kami memberi titik berat kepada keselamatan.', en: 'Our company puts the main emphasis on safety.', ja: '当社は安全に重点を置いています。' },
    { en: 'Usually as a verb: «menitikberatkan» (joined, because it has meN- and -kan).', ja: '動詞 «menitikberatkan» としてよく使います（meN- と -kan があるので一語）。' }),
  M('L-0747', 'salah faham', 'kerja', { en: 'A misunderstanding; a mix-up', ja: '誤解、行き違い' },
    { ms: 'Maaf, ini cuma salah faham.', en: 'Sorry, it’s just a misunderstanding.', ja: 'すみません、ただの誤解です。' }),
  // 🔗 Ditulis rapat (kata majmuk mantap)
  M('L-1286', 'beritahu', 'rapat', { en: 'to tell; to let someone know', ja: '知らせる、伝える' },
    { ms: 'Tolong beritahu saya kalau awak lambat.', en: 'Please let me know if you’re late.', ja: '遅れるなら知らせてください。' },
    { en: 'beri + tahu, written as one word. With meN-: «memberitahu».', ja: 'beri＋tahu を一語で書きます。meN- がつくと «memberitahu»。' }, ['beri', 'tahu']),
  M('L-0682', 'kerjasama', 'rapat', { en: 'Cooperation', ja: '協力' },
    { ms: 'Terima kasih atas kerjasama anda.', en: 'Thank you for your cooperation.', ja: 'ご協力ありがとうございます。' },
    { en: 'One word: «kerjasama». As a verb: «bekerjasama».', ja: '一語で «kerjasama»。動詞は «bekerjasama»。' }, ['kerja', 'sama']),
  M('L-0530', 'tandatangan', 'rapat', { en: 'signature', ja: '署名' },
    { ms: 'Sila tulis tandatangan anda di sini.', en: 'Please sign here.', ja: 'ここに署名してください。' },
    { en: 'One word, never «tanda tangan». To sign: «menandatangani».', ja: '一語で書き、«tanda tangan» とは書きません。「署名する」は «menandatangani»。' }, ['tanda', 'tangan']),
  M('L-2355', 'tanggungjawab', 'rapat', { en: 'responsibility', ja: '責任' },
    { ms: 'Ini tanggungjawab kita semua.', en: 'This is the responsibility of all of us.', ja: 'これは私たち全員の責任です。' },
    { en: 'Responsible: «bertanggungjawab».', ja: '「責任がある」は «bertanggungjawab»。' }, ['tanggung', 'jawab']),
  M('L-1296', 'kakitangan', 'rapat', { en: 'staff; employee', ja: '職員、スタッフ' },
    { ms: 'Semua kakitangan perlu datang ke mesyuarat.', en: 'All staff need to come to the meeting.', ja: '職員は全員会議に出なければなりません。' },
    { en: 'Not «legs and hands»: the people who work in a place.', ja: '「足と手」ではなく、そこで働く人たちのことです。' }, ['kaki', 'tangan']),
  M('L-0440', 'matahari', 'rapat', { en: 'sun', ja: '太陽' },
    { ms: 'Matahari sangat panas hari ini.', en: 'The sun is very hot today.', ja: '今日は日差しがとても強いです。' },
    { en: 'The eye (mata) of the day (hari), written as one word.', ja: '日（hari）の目（mata）。一語で書きます。' }, ['mata', 'hari']),
  M('L-2448', 'setiausaha', 'rapat', { en: 'secretary', ja: '秘書・書記' },
    { ms: 'Sila hubungi setiausaha saya.', en: 'Please contact my secretary.', ja: '秘書に連絡してください。' }, undefined, ['setia', 'usaha']),
  M('L-2449', 'jawatankuasa', 'rapat', { en: 'committee', ja: '委員会' },
    { ms: 'Jawatankuasa itu bermesyuarat setiap bulan.', en: 'The committee meets every month.', ja: 'その委員会は毎月会議を開きます。' }, undefined, ['jawatan', 'kuasa']),
  M('L-2450', 'warganegara', 'rapat', { en: 'citizen', ja: '国民・市民' },
    { ms: 'Dia warganegara Malaysia.', en: 'He is a Malaysian citizen.', ja: '彼はマレーシア国民です。' }, undefined, ['warga', 'negara']),
  M('L-2451', 'antarabangsa', 'rapat', { en: 'international', ja: '国際的な' },
    { ms: 'Kami tiba di lapangan terbang antarabangsa.', en: 'We arrived at the international airport.', ja: '国際空港に着きました。' }, undefined, ['antara', 'bangsa']),
];

export const wordsOf = (set: MajmukSet): Majmuk[] => MAJMUK.filter((x) => x.set === set);
export const MAJMUK_JA_REVIEW = 'pending';

// ✍️ Ejaan: the spelling rules, each with a card (rule, examples) and items (a sentence with a gap, the right form, two wrong forms).
export type EjaRule = 'jarak' | 'imbuhan' | 'gandaan';
export const EJA_RULES: EjaRule[] = ['jarak', 'imbuhan', 'gandaan'];
export interface EjaItem {
  rule: EjaRule;
  /** The compound row the answer is built from. */
  base: string;
  /** The sentence with BLANK for the gap (written ___ in the list below). */
  ms: string;
  right: string;
  wrong: [string, string];
  /** The sentence's meaning. */
  tr: Two;
  /** Why the right form is spelt that way (shown after the answer). */
  why: Two;
}

const APART: Two = { en: 'Most compounds are two words, even with a prefix alone (ber-, meN-, di-).', ja: 'ほとんどの複合語は二語。接頭辞（ber-, meN-, di-）だけなら離したままです。' };
const BOTH: Two = { en: 'A prefix and a suffix together (meN-…-kan, peN-…-an, di-…-kan) join the compound into one word.', ja: '接頭辞と接尾辞が両方つくと（meN-…-kan, peN-…-an, di-…-kan）一語に続けます。' };
const MANTAP: Two = { en: 'A joined compound is one word already: it takes affixes like any other word.', ja: '一語の複合語はふつうの語と同じように接辞をつけます。' };
const FIRST: Two = { en: 'To make a two-word compound plural, double the first word only.', ja: '二語の複合語を重ねるときは、最初の語だけを重ねます。' };
const WHOLE: Two = { en: 'A joined compound is doubled whole.', ja: '一語の複合語は全体を重ねます。' };
const NONE: Two = { en: 'No doubling after a number, «banyak» or «semua»: the word already says «more than one».', ja: '数字・«banyak»・«semua» のあとは重ねません（もう複数とわかるから）。' };

const E = (rule: EjaRule, base: string, ms: string, right: string, wrong: [string, string], tr: Two, why: Two): EjaItem => ({ rule, base, ms: ms.replace('___', BLANK), right, wrong, tr, why });

export const EJA_ITEMS: EjaItem[] = [
  // Imbuhan: a prefix alone keeps the compound apart; a prefix and a suffix join it; a joined compound takes affixes as usual.
  E('imbuhan', 'L-0016', 'Saya ___ atas bantuan anda.', 'berterima kasih', ['berterimakasih', 'ber-terima kasih'], { en: 'I am grateful for your help.', ja: 'ご協力に感謝しています。' }, APART),
  E('imbuhan', 'L-2444', 'Encik Lim akan ___ tugas pengurus.', 'mengambil alih', ['mengambilalih', 'meng-ambil alih'], { en: 'Mr Lim will take over the manager’s duties.', ja: 'リムさんがマネージャーの仕事を引き継ぎます。' }, APART),
  E('imbuhan', 'L-0813', 'Masalah itu sudah ___.', 'dikenal pasti', ['dikenalpasti', 'di kenal pasti'], { en: 'The problem has been identified.', ja: 'その問題はもう特定されました。' }, APART),
  E('imbuhan', 'L-0813', 'Kita perlu ___ punca masalah ini.', 'mengenal pasti', ['mengenalpasti', 'mengenal-pasti'], { en: 'We need to identify the cause of this problem.', ja: 'この問題の原因を特定する必要があります。' }, APART),
  E('imbuhan', 'L-2443', 'Maklumat ini ___ setiap hari.', 'dikemas kini', ['dikemaskini', 'di kemas kini'], { en: 'This information is updated every day.', ja: 'この情報は毎日更新されます。' }, APART),
  E('imbuhan', 'L-2443', 'Saya sedang ___ senarai nama.', 'mengemas kini', ['mengemaskini', 'mengemas-kini'], { en: 'I am updating the list of names.', ja: '名簿を更新しているところです。' }, APART),
  E('imbuhan', 'L-2445', 'Jalan ini akan ___ tahun depan.', 'dinaik taraf', ['dinaiktaraf', 'di naik taraf'], { en: 'This road will be upgraded next year.', ja: 'この道路は来年改良されます。' }, APART),
  E('imbuhan', 'L-2444', '___ syarikat itu berlaku pada tahun lalu.', 'Pengambilalihan', ['Pengambil alihan', 'Pengambilan alih'], { en: 'The takeover of the company happened last year.', ja: 'その会社の買収は去年行われました。' }, BOTH),
  E('imbuhan', 'L-2447', 'Syarikat kami ___ keselamatan.', 'menitikberatkan', ['menitik beratkan', 'menitikberat kan'], { en: 'Our company puts the emphasis on safety.', ja: '当社は安全を重視しています。' }, BOTH),
  E('imbuhan', 'L-2445', 'Kerajaan mahu ___ hospital lama itu.', 'menaiktarafkan', ['menaik tarafkan', 'menaik-tarafkan'], { en: 'The government wants to upgrade the old hospital.', ja: '政府はその古い病院を改良したいと考えています。' }, BOTH),
  E('imbuhan', 'L-0682', 'Kami ___ dengan syarikat dari Jepun.', 'bekerjasama', ['berkerjasama', 'ber-kerjasama'], { en: 'We work together with a company from Japan.', ja: '私たちは日本の会社と協力しています。' }, MANTAP),
  E('imbuhan', 'L-0530', 'Sila ___ borang ini.', 'tandatangani', ['tanda tangani', 'tandatangan i'], { en: 'Please sign this form.', ja: 'この用紙に署名してください。' }, MANTAP),
  E('imbuhan', 'L-1286', 'Saya sudah ___ dia tentang mesyuarat itu.', 'memberitahu', ['memberi tahu', 'meberitahu'], { en: 'I have already told her about the meeting.', ja: '会議のことはもう彼女に伝えました。' }, MANTAP),
  E('imbuhan', 'L-2355', 'Dia seorang pekerja yang ___.', 'bertanggungjawab', ['bertanggung jawab', 'ber-tanggungjawab'], { en: 'She is a responsible worker.', ja: '彼女は責任感のある社員です。' }, MANTAP),
  // Gandaan: the first word of a two-word compound; a joined compound whole; none after a number, banyak, semua.
  E('gandaan', 'L-0449', 'Kami nampak ___ dari tingkap hotel.', 'kapal-kapal terbang', ['kapal terbang-kapal terbang', 'kapal terbang-terbang'], { en: 'We saw planes from the hotel window.', ja: 'ホテルの窓から飛行機が見えました。' }, FIRST),
  E('gandaan', 'L-0555', '___ di hotel itu sangat bersih.', 'Bilik-bilik air', ['Bilik air-bilik air', 'Bilik air-air'], { en: 'The bathrooms in that hotel are very clean.', ja: 'そのホテルのバスルームはとても清潔です。' }, FIRST),
  E('gandaan', 'L-2460', '___ di kawasan ini tutup pada hari Ahad.', 'Kedai-kedai makan', ['Kedai makan-kedai makan', 'Kedai makan-makan'], { en: 'The eateries in this area are closed on Sunday.', ja: 'このあたりの食堂は日曜日は休みです。' }, FIRST),
  E('gandaan', 'L-2455', '___ di rumah itu luas.', 'Bilik-bilik tidur', ['Bilik tidur-bilik tidur', 'Bilik tidur-tidur'], { en: 'The bedrooms in that house are spacious.', ja: 'その家の寝室は広いです。' }, FIRST),
  E('gandaan', 'L-2449', '___ itu bermesyuarat pada hari yang sama.', 'Jawatankuasa-jawatankuasa', ['Jawatan-jawatankuasa', 'Jawatankuasa-kuasa'], { en: 'The committees met on the same day.', ja: '各委員会は同じ日に会議を開きました。' }, WHOLE),
  E('gandaan', 'L-0369', 'Ayah membeli banyak ___ hari ini.', 'surat khabar', ['surat-surat khabar', 'surat khabar-surat khabar'], { en: 'Dad bought a lot of newspapers today.', ja: '父は今日新聞をたくさん買いました。' }, NONE),
  E('gandaan', 'L-1296', 'Semua ___ perlu memakai pas.', 'kakitangan', ['kakitangan-kakitangan', 'kaki-kakitangan'], { en: 'All staff must wear a pass.', ja: '職員は全員パスをつけなければなりません。' }, NONE),
  E('gandaan', 'L-2431', 'Encik Ali ada tiga orang ___.', 'anak lelaki', ['anak-anak lelaki', 'anak lelaki-lelaki'], { en: 'Mr Ali has three sons.', ja: 'アリさんには息子が三人います。' }, NONE),
];

/** Wrong spacings of a compound for a «jarak» question: a two-word one joined and hyphenated; a joined one split and hyphenated. */
export function jarakWrong(x: Majmuk): [string, string] {
  if (x.joined) return [x.parts.join(' '), x.parts.join('-')];
  const w = x.ms.split(' ');
  return [w.join(''), w.join('-')];
}
const JARAK_WHY = (x: Majmuk): Two =>
  x.joined
    ? { en: `«${x.ms}» is one of the compounds written as one word (kata majmuk mantap).`, ja: `«${x.ms}» は一語で書く複合語（kata majmuk mantap）の一つです。` }
    : { en: `«${x.ms}» is written as ${x.parts.length === 2 ? 'two' : 'three'} words, never joined or with a hyphen.`, ja: `«${x.ms}» は${x.parts.length === 2 ? '二' : '三'}語で書きます（続けたりハイフンでつないだりしません）。` };
/** A «jarak» item: the compound's example sentence with the compound gapped, the right spacing and two wrong ones. Hyphenated
 * words (pusat beli-belah) and capitalised names (Hari Raya) are left out: their spacing is not the point. */
export function jarakItem(x: Majmuk): EjaItem | null {
  if (x.ms.includes('-') || x.ms !== x.ms.toLowerCase() || !x.example.ms.includes(x.ms) && !x.example.ms.includes(cap(x.ms))) return null;
  const right = x.example.ms.includes(x.ms) ? x.ms : cap(x.ms);
  const wrong = jarakWrong(x).map((w) => (right === x.ms ? w : cap(w))) as [string, string];
  return { rule: 'jarak', base: x.id, ms: x.example.ms.replace(right, BLANK), right, wrong, tr: { en: x.example.en, ja: x.example.ja }, why: JARAK_WHY(x) };
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const JARAK_ITEMS: EjaItem[] = MAJMUK.map(jarakItem).filter((x): x is EjaItem => !!x);
export const ejaItems = (rule: EjaRule): EjaItem[] => (rule === 'jarak' ? JARAK_ITEMS : EJA_ITEMS.filter((x) => x.rule === rule));
/** Every spelling item. */
export const ALL_EJA = (): EjaItem[] => [...JARAK_ITEMS, ...EJA_ITEMS];

/** The rule cards on the ✍️ set screen: the rule, right and wrong examples. */
export interface EjaCard { rule: EjaRule; title: Two; points: Two[]; right: string[]; wrong: string[] }
export const EJA_CARDS: EjaCard[] = [
  {
    rule: 'jarak',
    title: { en: 'Apart or joined?', ja: '離す？続ける？' },
    points: [
      { en: 'Most compounds are written as two words: kapal terbang, bilik air, ibu bapa.', ja: 'ほとんどの複合語は二語で書きます：kapal terbang, bilik air, ibu bapa。' },
      { en: 'A short list is written as one word: beritahu, kerjasama, tandatangan, tanggungjawab, kakitangan, matahari, setiausaha, jawatankuasa, warganegara, antarabangsa.', ja: '一語で書く短いリストがあります：beritahu, kerjasama, tandatangan, tanggungjawab, kakitangan, matahari, setiausaha, jawatankuasa, warganegara, antarabangsa。' },
      { en: 'Never with a hyphen: a hyphen is for doubled words (buku-buku, beli-belah).', ja: 'ハイフンは使いません。ハイフンは重複語用です（buku-buku, beli-belah）。' },
    ],
    right: ['kapal terbang', 'kerjasama'],
    wrong: ['kapalterbang', 'kapal-terbang', 'kerja sama'],
  },
  {
    rule: 'imbuhan',
    title: { en: 'With affixes', ja: '接辞がつくとき' },
    points: [APART, BOTH, MANTAP],
    right: ['mengambil alih', 'dikemas kini', 'pengambilalihan', 'menitikberatkan', 'menandatangani'],
    wrong: ['mengambilalih', 'dikemaskini', 'pengambil alihan', 'menitik beratkan', 'menanda tangani'],
  },
  {
    rule: 'gandaan',
    title: { en: 'Doubling', ja: '重ねるとき' },
    points: [FIRST, WHOLE, NONE],
    right: ['kapal-kapal terbang', 'jawatankuasa-jawatankuasa', 'tiga orang anak lelaki'],
    wrong: ['kapal terbang-kapal terbang', 'jawatan-jawatankuasa', 'tiga orang anak-anak lelaki'],
  },
];

// Rounds.
export type MajmukDir = 'meaning' | 'pick' | 'use' | 'part' | EjaRule;
export interface MajmukQuestion {
  set: MajmukSet;
  dir: MajmukDir;
  /** The compound (word sets) or the compound the spelling item is built from. */
  word: Majmuk;
  /** meaning: meaning keys 'm:<id>'; pick / use: compounds; part: single words; eja: spellings. */
  options: string[];
  answer: number;
  /** use / eja: the sentence with the gap. part: the compound with one word gapped. */
  blank?: string;
  /** Spelling items: the item. */
  eja?: EjaItem;
}

const shuffled = <T,>(xs: T[], rnd: () => number): T[] => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const wordsIn = (x: Majmuk) => new Set(x.parts.map((w) => w.toLowerCase()));
const shares = (x: Majmuk, y: Majmuk) => [...wordsIn(x)].some((w) => wordsIn(y).has(w));

/** Distractor compounds for x: ones that share a word with it first (bilik air / bilik tidur, air mata / mata air), then the same
 * set, then any set. */
export function others(x: Majmuk, n: number, rnd: () => number): Majmuk[] {
  const pool = MAJMUK.filter((y) => y.id !== x.id);
  const sharing = shuffled(pool.filter((y) => shares(x, y)), rnd);
  const same = shuffled(pool.filter((y) => !shares(x, y) && y.set === x.set), rnd);
  const rest = shuffled(pool.filter((y) => !shares(x, y) && y.set !== x.set), rnd);
  return [...sharing.slice(0, 2), ...same, ...rest, ...sharing.slice(2)].slice(0, n);
}

/** The example with the compound gapped (case kept for a sentence-initial compound). */
export function blankOf(x: Majmuk): string {
  if (x.example.ms.includes(x.ms)) return x.example.ms.replace(x.ms, BLANK);
  return x.example.ms.replace(cap(x.ms), BLANK);
}
/** The gapped word of a «part» question: the last word of a two- or three-word compound. */
export const partOf = (x: Majmuk): string => x.parts[x.parts.length - 1];
export const frameOf = (x: Majmuk): string => [...x.parts.slice(0, -1), BLANK].join(' ');
/** Words a «part» question may offer: the last words of other compounds that do not make another compound with the same start. */
export function partOptions(x: Majmuk, rnd: () => number): string[] {
  const right = partOf(x);
  const start = x.parts.slice(0, -1).join(' ');
  const made = new Set(MAJMUK.map((y) => y.ms.toLowerCase()));
  const cands = [...new Set(MAJMUK.filter((y) => !y.joined && y.id !== x.id).map(partOf))].filter(
    (w) => w !== right && w === w.toLowerCase() && !w.includes('-') && !made.has(`${start} ${w}`.toLowerCase()),
  );
  const near = shuffled(cands.filter((w) => MAJMUK.some((y) => y.set === x.set && partOf(y) === w)), rnd);
  const far = shuffled(cands.filter((w) => !near.includes(w)), rnd);
  return shuffled([right, ...[...near.slice(0, 2), ...far].slice(0, 3)], rnd);
}

function ejaQuestion(it: EjaItem, set: MajmukSet, rnd: () => number): MajmukQuestion {
  const opts = shuffled([it.right, ...it.wrong], rnd);
  return { set, dir: it.rule, word: MAJMUK.find((y) => y.id === it.base)!, options: opts, answer: opts.indexOf(it.right), blank: it.ms, eja: it };
}

export function question(x: Majmuk, dir: Exclude<MajmukDir, EjaRule> | 'jarak', rnd: () => number = Math.random): MajmukQuestion {
  if (dir === 'part' && x.joined) dir = 'jarak';
  if (dir === 'part' && x.ms.includes('-')) dir = 'meaning';
  if (dir === 'jarak') {
    const it = jarakItem(x);
    if (it) return ejaQuestion(it, x.set, rnd);
    dir = 'meaning';
  }
  if (dir === 'meaning') {
    const keys = shuffled([`m:${x.id}`, ...others(x, 3, rnd).map((y) => `m:${y.id}`)], rnd);
    return { set: x.set, dir, word: x, options: keys, answer: keys.indexOf(`m:${x.id}`) };
  }
  if (dir === 'part') {
    const opts = partOptions(x, rnd);
    return { set: x.set, dir, word: x, options: opts, answer: opts.indexOf(partOf(x)), blank: frameOf(x) };
  }
  const opts = shuffled([x.ms, ...others(x, 3, rnd).map((y) => y.ms)], rnd);
  return { set: x.set, dir, word: x, options: opts, answer: opts.indexOf(x.ms), blank: dir === 'use' ? blankOf(x) : undefined };
}

/** A word round: eight questions on one set (every compound at least once where the set has eight or fewer), mixed directions. */
export const ROUND_DIRS: Exclude<MajmukDir, EjaRule>[] = ['meaning', 'use', 'pick', 'part', 'use', 'meaning', 'pick', 'part'];
/** A spelling round: eight items, three on spacing, three on affixes, two on doubling. */
export const EJA_DIRS: EjaRule[] = ['jarak', 'imbuhan', 'gandaan', 'jarak', 'imbuhan', 'jarak', 'imbuhan', 'gandaan'];

export function majmukRound(set: MajmukSet, rnd: () => number = Math.random): MajmukQuestion[] {
  if (set === 'eja') {
    const bags: Record<EjaRule, EjaItem[]> = { jarak: shuffled(JARAK_ITEMS, rnd), imbuhan: shuffled(ejaItems('imbuhan'), rnd), gandaan: shuffled(ejaItems('gandaan'), rnd) };
    return EJA_DIRS.map((r) => ejaQuestion(bags[r].shift()!, 'eja', rnd));
  }
  const pool = wordsOf(set);
  const order: Majmuk[] = [];
  while (order.length < ROUND_DIRS.length) order.push(...shuffled(pool, rnd));
  return ROUND_DIRS.map((d, i) => question(order[i], d, rnd));
}

/** The text of a meaning key ('m:<id>') in the interface language. */
export function meaningText(key: string, lang: 'en' | 'ja' | string): string {
  const x = MAJMUK.find((y) => `m:${y.id}` === key)!;
  return lang === 'ja' ? x.meaning.ja : x.meaning.en;
}

/** Every Malay sentence the trainer shows, with spelling gaps left empty (for the word guard in tests; the spelling answers are
 * checked against their rule by `spellings()`). */
export const majmukStrings = (): string[] => [...MAJMUK.flatMap((x) => [x.ms, x.example.ms]), ...EJA_ITEMS.map((x) => x.ms.replace(BLANK, ''))];

const VOWEL = /^[aeiou]/;
/** meN- / peN- with their sound changes (as Lanjutan › Imbuhan). */
export function nasal(root: string, P: 'me' | 'pe'): string {
  if (/^ny|^[lmnrwy]/.test(root)) return P + root;
  if (/^[bv]/.test(root)) return P + 'm' + root;
  if (/^[pf]/.test(root)) return P + 'm' + root.slice(1);
  if (/^[cdjz]/.test(root)) return P + 'n' + root;
  if (/^t/.test(root)) return P + 'n' + root.slice(1);
  if (/^s/.test(root)) return P + 'ny' + root.slice(1);
  if (/^k/.test(root)) return P + 'ng' + root.slice(1);
  if (VOWEL.test(root) || /^[gh]/.test(root)) return P + 'ng' + root;
  return P + root;
}
const berOf = (r: string) => (r.startsWith('r') || r.startsWith('kerja') ? 'be' + r : 'ber' + r);
/** The spellings the rules give a compound: with a prefix alone (apart), with a prefix and a suffix (joined), a joined compound
 * with affixes as usual, and its doubled forms (first word only; a joined one whole) or the plain form (after banyak, semua, a number). */
export function spellings(x: Majmuk): Record<EjaRule, string[]> {
  const ms = x.ms.toLowerCase();
  if (x.joined) {
    return {
      jarak: [ms],
      imbuhan: [berOf(ms), nasal(ms, 'me'), nasal(ms, 'me') + 'i', nasal(ms, 'me') + 'kan', 'di' + ms, 'di' + ms + 'i', ms + 'i', nasal(ms, 'pe') + 'an'],
      gandaan: [`${ms}-${ms}`, ms],
    };
  }
  const [w1, ...rest] = ms.split(' ');
  const tail = ' ' + rest.join(' ');
  const j = ms.replace(/ /g, '');
  return {
    jarak: [ms],
    imbuhan: [berOf(w1) + tail, nasal(w1, 'me') + tail, 'di' + w1 + tail, nasal(j, 'pe') + 'an', nasal(j, 'me') + 'kan', nasal(j, 'me') + 'i', 'di' + j + 'kan', 'di' + j + 'i'],
    gandaan: [`${w1}-${w1}${tail}`, ms],
  };
}
