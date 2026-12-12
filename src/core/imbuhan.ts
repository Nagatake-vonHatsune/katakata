// Imbuhan (Lanjutan): one trainer per main Malay affix, plus «Satu akar» (one root, many words). Pure data and generators (no
// DOM). Every word is a live ledger row (src/core/imbuhan-words.ts, generated from the ledger and checked against it by
// tests/unit/imbuhan.test.ts), and every meaning shown is that row's whole Meaning. Spellings asked for are built by the
// sound-change rules (`nasal`), and the test checks that the rules give every listed form; the wrong spellings offered are
// built the same way and are never live ledger words (they are shown, crossed out once answered, and never spoken).
//
// Sam, 12 Dec 2026: «imbuhan trainers for each type of main imbuhan». Grammar as in Tatabahasa Dewan: the passive with di-
// takes a third-person doer («oleh ibu»); with saya or kamu Malay says «Surat itu saya tulis», so no sentence here has
// «oleh saya». The Japanese is a draft until native review. Practice only: nothing is written.

import { IMBUHAN_WORDS } from './imbuhan-words';

export type ImbPart = 'ber' | 'meN' | 'di' | 'ter' | 'kan' | 'i' | 'peN' | 'an' | 'keAn' | 'peNan' | 'perAn' | 'akar';
export const IMB_PARTS: ImbPart[] = ['ber', 'meN', 'di', 'ter', 'kan', 'i', 'peN', 'an', 'keAn', 'peNan', 'perAn', 'akar'];
export const IMB_PART_MS: Record<ImbPart, string> = {
  ber: 'ber-', meN: 'meN-', di: 'di-', ter: 'ter-', kan: '-kan', i: '-i', peN: 'pe- / peN-', an: '-an', keAn: 'ke-…-an', peNan: 'peN-…-an', perAn: 'per-…-an', akar: 'Satu akar',
};
export const IMB_JA_REVIEW = 'pending';

export interface Two { en: string; ja: string }
export const meaningOf = (w: string): Two => {
  const e = IMBUHAN_WORDS[w];
  if (!e) throw new Error('imbuhan: no ledger word ' + w);
  return { en: e[1], ja: e[2] };
};

// ---- sound changes ----

const VOWEL = /^[aeiou]/;
/** meN- / peN- on a root: the N follows the root's first sound (Tatabahasa Dewan). P is 'me' or 'pe'. */
export function nasal(root: string, P: 'me' | 'pe'): string {
  if (root === 'cas') return P + 'nge' + root; // one syllable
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
/** ber- on a root: be- before r and before kerja; bel- in belajar. */
export function berOf(root: string): string {
  if (root === 'ajar') return 'belajar';
  if (root.startsWith('r') || root === 'kerja') return 'be' + root;
  return 'ber' + root;
}
/** Real words that a wrong spelling could happen to spell (never offered as a wrong answer). */
export const REAL_LOOKALIKES = new Set(['menari', 'menaiki', 'mengantar', 'penyakit', 'pengajar', 'penyerangan', 'penentangan']);
/**
 * The wrong spellings, most likely first: the bare prefix (me + tulis), the right nasal with the first letter kept or dropped the
 * other way (mentulis, memfahami, memeli), then the other nasals with the root left whole (menbeli, mengtulis). P is 'me' or 'pe'.
 */
export function nasalVariants(root: string, P: 'me' | 'pe', suffix = ''): string[] {
  const right = nasal(root, P);
  const out = [P + root];
  if (/^[ptskf]/.test(root) && root !== 'cas') out.push(right.slice(0, right.length - (root.length - 1)) + root);
  else if (/^[bcdj]/.test(root) && root !== 'cas') out.push(right.slice(0, right.length - root.length) + root.slice(1));
  for (const n of ['m', 'n', 'ng', 'ny']) out.push(P + n + root);
  return out.map((x) => x + suffix);
}
export const berVariants = (root: string): string[] => ['ber' + root, 'be' + root, 'bel' + root, 'me' + root];

// ---- the parts ----

export interface ImbItem {
  /** The word (a live ledger row). */
  form: string;
  /** Its root or base word (a live ledger row), when the part asks about it. */
  base?: string;
  /** For a «sort» part, the job the affix does here. */
  sort?: string;
}
export interface ImbSentence { ms: string; me: string; di: string; answer: 'me' | 'di'; en: string; ja: string }
export interface ImbPartData {
  items: ImbItem[];
  /** The question kinds a round of this part draws from. */
  dirs: ImbDir[];
  /** For the spelling question: how the form is built from its base. */
  build?: (base: string) => string;
  variants?: (base: string) => string[];
  /** The sort labels (i18n keys imb.sort.<part>.<label>). */
  sorts?: string[];
  sentences?: ImbSentence[];
  /** Word families (Satu akar). */
  families?: string[][];
  /** The card's notes (en, ja). */
  notes: Two[];
  /** The card's sound-change table: rule and example. */
  table?: Array<{ rule: Two; ex: string }>;
}
export type ImbDir = 'form' | 'root' | 'meaning' | 'pick' | 'sort' | 'cloze';

const it = (form: string, base?: string, sort?: string): ImbItem => ({ form, base, sort });
const meTable: Array<{ rule: Two; ex: string }> = [
  { rule: { en: 'b, v → mem-', ja: 'b, v → mem-' }, ex: 'beli → membeli' },
  { rule: { en: 'p, f → mem-, the p or f drops', ja: 'p, f → mem-（p・f は消える）' }, ex: 'pilih → memilih' },
  { rule: { en: 'c, d, j, z → men-', ja: 'c, d, j, z → men-' }, ex: 'cari → mencari' },
  { rule: { en: 't → men-, the t drops', ja: 't → men-（t は消える）' }, ex: 'tulis → menulis' },
  { rule: { en: 's → meny-, the s drops', ja: 's → meny-（s は消える）' }, ex: 'simpan → menyimpan' },
  { rule: { en: 'k → meng-, the k drops', ja: 'k → meng-（k は消える）' }, ex: 'kira → mengira' },
  { rule: { en: 'a vowel, g, h → meng-', ja: '母音・g・h → meng-' }, ex: 'ambil → mengambil, hantar → menghantar' },
  { rule: { en: 'l, m, n, ny, r, w, y → me-', ja: 'l, m, n, ny, r, w, y → me-' }, ex: 'masak → memasak, nyanyi → menyanyi' },
  { rule: { en: 'one syllable → menge-', ja: '1音節 → menge-' }, ex: 'cas → mengecas' },
];

export const IMB: Record<ImbPart, ImbPartData> = {
  ber: {
    items: [it('berehat', 'rehat'), it('bekerja', 'kerja'), it('belajar', 'ajar'), it('bermain', 'main'), it('bercakap', 'cakap'), it('berjalan', 'jalan'), it('bercuti', 'cuti'), it('berubah', 'ubah')],
    dirs: ['form', 'root', 'meaning'],
    build: berOf,
    variants: berVariants,
    notes: [
      { en: 'ber- makes a verb of doing or being, usually with no object: bermain (play), bercuti (be on holiday), berjalan (walk).', ja: 'ber- は「〜する・〜している」という動詞を作ります。ふつう目的語をとりません：bermain（遊ぶ）、bercuti（休暇をとる）、berjalan（歩く）。' },
      { en: 'Before a root that starts with r it is be-: be + rehat = berehat. Also be- in bekerja. One exception: belajar (from ajar).', ja: 'r で始まる語根には be-：be + rehat = berehat。bekerja も be-。例外は belajar（ajar から）。' },
      { en: 'Compare meN-: «Saya bermain» (I play), but «Saya membeli roti» (I buy bread: meN- verbs often take an object).', ja: 'meN- と比べると：«Saya bermain»（遊ぶ）、«Saya membeli roti»（パンを買う。meN- 動詞は目的語をとることが多い）。' },
    ],
  },
  meN: {
    items: [
      it('membeli', 'beli'), it('membaca', 'baca'), it('membuka', 'buka'), it('membayar', 'bayar'), it('memanggil', 'panggil'), it('memilih', 'pilih'), it('memandu', 'pandu'), it('memakai', 'pakai'),
      it('memasak', 'masak'), it('mencari', 'cari'), it('mencuci', 'cuci'), it('mendengar', 'dengar'), it('menjawab', 'jawab'), it('menjual', 'jual'), it('menunggu', 'tunggu'), it('menulis', 'tulis'),
      it('menutup', 'tutup'), it('menukar', 'tukar'), it('menolong', 'tolong'), it('menerima', 'terima'), it('menyimpan', 'simpan'), it('menyemak', 'semak'), it('menyewa', 'sewa'), it('mengira', 'kira'),
      it('mengambil', 'ambil'), it('mengajar', 'ajar'), it('mengisi', 'isi'), it('menghantar', 'hantar'), it('mengecas', 'cas'), it('menyanyi', 'nyanyi'),
    ],
    dirs: ['form', 'form', 'root', 'meaning'],
    build: (b) => nasal(b, 'me'),
    variants: (b) => nasalVariants(b, 'me'),
    table: meTable,
    notes: [
      { en: 'meN- makes the usual active verb, with a doer and often an object: Saya membeli roti. The N changes with the root\'s first sound (the table).', ja: 'meN- は、する人がいて目的語をとることが多い、ふつうの能動の動詞を作ります：Saya membeli roti。N の形は語根の最初の音で変わります（表）。' },
      { en: 'p, t, s, k drop after the prefix: pilih → memilih, tulis → menulis, simpan → menyimpan, kira → mengira.', ja: 'p, t, s, k は接頭辞のあとで消えます：pilih → memilih、tulis → menulis、simpan → menyimpan、kira → mengira。' },
      { en: 'In everyday speech people often leave meN- off (Saya beli roti). In writing, use the full form.', ja: '日常会話では meN- を省くことがよくあります（Saya beli roti）。書くときは完全な形を使います。' },
    ],
  },
  di: {
    items: [
      it('dibuat', 'buat'), it('dibeli', 'beli'), it('dibaca', 'baca'), it('ditulis', 'tulis'), it('dibuka', 'buka'), it('ditutup', 'tutup'), it('dibayar', 'bayar'), it('dihantar', 'hantar'),
      it('dimasak', 'masak'), it('disewa', 'sewa'), it('dijual', 'jual'), it('dicuci', 'cuci'), it('dimakan', 'makan'), it('diminum', 'minum'), it('dipanggil', 'panggil'),
    ],
    dirs: ['cloze', 'cloze', 'cloze', 'meaning', 'root'],
    sentences: [
      { ms: 'Ibu _____ nasi.', me: 'memasak', di: 'dimasak', answer: 'me', en: 'Mum cooks rice.', ja: '母はご飯を炊きます。' },
      { ms: 'Nasi itu _____ oleh ibu.', me: 'memasak', di: 'dimasak', answer: 'di', en: 'The rice was cooked by Mum.', ja: 'そのご飯は母が炊きました。' },
      { ms: 'Abang _____ buku itu.', me: 'membaca', di: 'dibaca', answer: 'me', en: 'My brother reads that book.', ja: '兄はその本を読みます。' },
      { ms: 'Buku itu _____ oleh abang.', me: 'membaca', di: 'dibaca', answer: 'di', en: 'That book was read by my brother.', ja: 'その本は兄が読みました。' },
      { ms: 'Ayah _____ surat.', me: 'menulis', di: 'ditulis', answer: 'me', en: 'Dad writes a letter.', ja: '父は手紙を書きます。' },
      { ms: 'Surat ini _____ oleh ayah.', me: 'menulis', di: 'ditulis', answer: 'di', en: 'This letter was written by Dad.', ja: 'この手紙は父が書きました。' },
      { ms: 'Kedai itu _____ kasut.', me: 'menjual', di: 'dijual', answer: 'me', en: 'That shop sells shoes.', ja: 'その店は靴を売っています。' },
      { ms: 'Kasut _____ di kedai itu.', me: 'menjual', di: 'dijual', answer: 'di', en: 'Shoes are sold in that shop.', ja: '靴はその店で売られています。' },
      { ms: 'Ayah sudah _____ bil itu.', me: 'membayar', di: 'dibayar', answer: 'me', en: 'Dad has paid the bill.', ja: '父はもう請求書を払いました。' },
      { ms: 'Bil itu sudah _____.', me: 'membayar', di: 'dibayar', answer: 'di', en: 'The bill has been paid.', ja: '請求書はもう支払われました。' },
      { ms: 'Abang _____ kereta pada hari Ahad.', me: 'mencuci', di: 'dicuci', answer: 'me', en: 'My brother washes the car on Sundays.', ja: '兄は日曜日に車を洗います。' },
      { ms: 'Kereta itu _____ oleh abang.', me: 'mencuci', di: 'dicuci', answer: 'di', en: 'The car was washed by my brother.', ja: 'その車は兄が洗いました。' },
      { ms: 'Syarikat itu _____ barang kami.', me: 'menghantar', di: 'dihantar', answer: 'me', en: 'That company delivers our goods.', ja: 'その会社が私たちの品物を届けます。' },
      { ms: 'Barang kami sudah _____.', me: 'menghantar', di: 'dihantar', answer: 'di', en: 'Our goods have been delivered.', ja: '私たちの品物はもう届けられました。' },
      { ms: 'Pekerja itu _____ kedai pukul lapan.', me: 'membuka', di: 'dibuka', answer: 'me', en: 'The worker opens the shop at eight.', ja: 'その従業員は8時に店を開けます。' },
      { ms: 'Kedai ini _____ pukul lapan.', me: 'membuka', di: 'dibuka', answer: 'di', en: 'This shop opens at eight.', ja: 'この店は8時に開きます。' },
      { ms: 'Ibu _____ kek.', me: 'membuat', di: 'dibuat', answer: 'me', en: 'Mum makes a cake.', ja: '母はケーキを作ります。' },
      { ms: 'Kek ini _____ oleh ibu.', me: 'membuat', di: 'dibuat', answer: 'di', en: 'This cake was made by Mum.', ja: 'このケーキは母が作りました。' },
    ],
    notes: [
      { en: 'di- turns the sentence round: the thing comes first and di- goes on the root. Ibu memasak nasi → Nasi itu dimasak oleh ibu. «oleh» means «by».', ja: 'di- は文の向きを変えます。物が先に来て、語根に di- をつけます：Ibu memasak nasi → Nasi itu dimasak oleh ibu。«oleh» は「〜によって」。' },
      { en: 'Use di- when the thing is what you are talking about: Kedai ini dibuka pukul lapan. Often there is no «oleh» at all.', ja: '物が話題のときに di- を使います：Kedai ini dibuka pukul lapan。«oleh» がないことも多いです。' },
      { en: 'di- takes no sound changes: tulis → ditulis (not «dinulis»). With saya or kamu as the doer, say «Surat itu saya tulis», not «ditulis oleh saya».', ja: 'di- では音が変わりません：tulis → ditulis（«dinulis» ではない）。する人が saya・kamu のときは «ditulis oleh saya» ではなく «Surat itu saya tulis» と言います。' },
    ],
  },
  ter: {
    items: [
      it('termurah', 'murah', 'paling'), it('terbesar', 'besar', 'paling'), it('terbaik', 'baik', 'paling'), it('tertinggi', 'tinggi', 'paling'), it('terdekat', 'dekat', 'paling'), it('tertua', 'tua', 'paling'), it('termuda', 'muda', 'paling'), it('terjauh', 'jauh', 'paling'),
      it('tertinggal', undefined, 'accident'), it('terlupa', undefined, 'accident'), it('terjatuh', undefined, 'accident'), it('tertidur', undefined, 'accident'), it('tertumpah', undefined, 'accident'), it('terlepas', undefined, 'accident'),
    ],
    dirs: ['sort', 'sort', 'meaning', 'meaning', 'root'],
    sorts: ['paling', 'accident'],
    notes: [
      { en: 'ter- + an adjective = «the most», the same as paling: termurah = paling murah, terdekat = paling dekat.', ja: 'ter- ＋形容詞＝「一番〜」で、paling と同じ：termurah = paling murah、terdekat = paling dekat。' },
      { en: 'ter- + an action often means it happened by accident or without meaning to: tertinggal (left behind), terlupa (forgot), tertidur (dozed off).', ja: 'ter- ＋動作は「うっかり・思わず〜してしまった」ことが多い：tertinggal（置き忘れた）、terlupa（うっかり忘れた）、tertidur（寝てしまった）。' },
      { en: 'Look at the root: a quality (murah, besar) → «the most»; an action (tidur, lupa) → «by accident».', ja: '語根を見ましょう：性質（murah, besar）→「一番」、動作（tidur, lupa）→「うっかり」。' },
    ],
  },
  kan: {
    items: [
      it('belikan', 'beli', 'for'), it('ambilkan', 'ambil', 'for'), it('bukakan', 'buka', 'for'), it('tutupkan', 'tutup', 'for'),
      it('besarkan', 'besar', 'make'), it('bersihkan', 'bersih', 'make'), it('kosongkan', 'kosong', 'make'),
      it('melaporkan', undefined, 'verb'), it('membatalkan', 'batal', 'verb'), it('menangguhkan', 'tangguh', 'verb'), it('menunjukkan', 'tunjuk', 'verb'),
    ],
    dirs: ['sort', 'sort', 'meaning', 'meaning', 'root'],
    sorts: ['for', 'make', 'verb'],
    notes: [
      { en: 'Do it for someone (in requests): Tolong belikan saya roti (buy me some bread). Ambilkan, bukakan, tutupkan work the same way.', ja: '人のために〜する（依頼）：Tolong belikan saya roti（パンを買ってきて）。ambilkan・bukakan・tutupkan も同じ。' },
      { en: 'Make it so, with an adjective: bersihkan bilik (clean the room = make it clean), kosongkan meja (clear the table).', ja: '形容詞につけて「〜にする」：bersihkan bilik（部屋をきれいにする）、kosongkan meja（机を空ける）。' },
      { en: 'Many meN-…-kan verbs: melaporkan (report), membatalkan (cancel), menangguhkan (postpone), menunjukkan (show).', ja: 'meN-…-kan の動詞もたくさん：melaporkan（報告する）、membatalkan（取り消す）、menangguhkan（延期する）、menunjukkan（示す）。' },
    ],
  },
  i: {
    items: [it('hubungi'), it('baiki'), it('menghubungi'), it('membaiki', 'baik'), it('memahami', 'faham'), it('melalui')],
    dirs: ['meaning', 'meaning', 'form', 'meaning'],
    build: (b) => nasal(b, 'me') + 'i',
    variants: (b) => nasalVariants(b, 'me', 'i'),
    notes: [
      { en: '-i points the action at a person or a place: Sila hubungi kami (please contact us), Tolong baiki paip ini (please repair it).', ja: '-i は動作を人や場所に向けます：Sila hubungi kami（ご連絡ください）、baiki（修理して）。' },
      { en: 'With meN- the sound changes still apply: baik → membaiki, faham → memahami (f drops like p).', ja: 'meN- がつくと音の変化もそのまま：baik → membaiki、faham → memahami（f は p と同じく消える）。' },
      { en: 'Don\'t mix -i and -kan: «hubungi» is to contact someone; «hubungkan» is to connect two things.', ja: '-i と -kan を混ぜないこと：«hubungi» は人に連絡する、«hubungkan» は二つをつなぐ。' },
    ],
  },
  peN: {
    items: [
      it('pekerja', 'kerja'), it('pelajar', 'ajar'), it('pesakit', 'sakit'), it('pemandu', 'pandu'), it('pengurus', 'urus'), it('pembantu', 'bantu'), it('penyanyi', 'nyanyi'), it('pencetak', 'cetak'),
      it('pengguna', 'guna'), it('pemanggil', 'panggil'), it('penerima', 'terima'),
    ],
    dirs: ['form', 'root', 'meaning', 'meaning'],
    build: (b) => nasal(b, 'pe'),
    variants: (b) => nasalVariants(b, 'pe'),
    notes: [
      { en: 'pe- / peN- makes the person (or the machine) that does it: pemandu (driver), pengurus (manager), pencetak (printer).', ja: 'pe- / peN- は「〜する人（機械）」を作ります：pemandu（運転手）、pengurus（マネージャー）、pencetak（プリンター）。' },
      { en: 'peN- follows the same sound changes as meN-: pandu → memandu → pemandu; terima → menerima → penerima.', ja: 'peN- は meN- と同じ音の変化をします：pandu → memandu → pemandu、terima → menerima → penerima。' },
      { en: 'Words that go with a ber- verb take plain pe-: bekerja → pekerja, belajar → pelajar.', ja: 'ber- 動詞と組になる語は pe- だけ：bekerja → pekerja、belajar → pelajar。' },
    ],
  },
  an: {
    items: [it('makanan', 'makan'), it('minuman', 'minum'), it('bacaan', 'baca'), it('tulisan', 'tulis'), it('jawapan', 'jawab'), it('latihan', 'latih'), it('tempahan', 'tempah'), it('pilihan', 'pilih'), it('mainan', 'main'), it('jemputan', 'jemput'), it('masakan', 'masak')],
    dirs: ['meaning', 'pick', 'root', 'meaning'],
    notes: [
      { en: '-an makes a thing: what you do it to or what comes out of it: makan → makanan (food), baca → bacaan (reading), pilih → pilihan (choice).', ja: '-an は「物」を作ります（する対象や結果）：makan → makanan（食べ物）、baca → bacaan（読み物）、pilih → pilihan（選択肢）。' },
      { en: 'Mind the spelling: jawab + -an = jawapan.', ja: 'つづりに注意：jawab ＋ -an = jawapan。' },
    ],
  },
  keAn: {
    items: [it('ketinggian', 'tinggi'), it('kepanjangan', 'panjang'), it('kesihatan', 'sihat'), it('kerosakan', 'rosak'), it('keputusan', 'putus'), it('keselamatan', 'selamat'), it('kebenaran', 'benar'), it('kesilapan', 'silap'), it('kecemasan'), it('kemalangan')],
    dirs: ['meaning', 'pick', 'root', 'meaning'],
    notes: [
      { en: 'ke-…-an makes an abstract noun, often from an adjective: tinggi → ketinggian (height), sihat → kesihatan (health), selamat → keselamatan (safety).', ja: 'ke-…-an は抽象名詞を作ります。形容詞からが多い：tinggi → ketinggian（高さ）、sihat → kesihatan（健康）、selamat → keselamatan（安全）。' },
      { en: 'Some name something that happens: kemalangan (accident), kecemasan (emergency), kerosakan (damage, a fault).', ja: '出来事を表すものも：kemalangan（事故）、kecemasan（緊急事態）、kerosakan（故障）。' },
      { en: 'The meaning can move from the root: benar (true) → kebenaran (permission, as in «minta kebenaran»).', ja: '意味が語根から離れることも：benar（本当の）→ kebenaran（許可。«minta kebenaran»）。' },
    ],
  },
  peNan: {
    items: [it('penerbangan', 'terbang'), it('penghantaran', 'hantar'), it('pengurusan', 'urus'), it('penulisan', 'tulis'), it('penerangan', 'terang'), it('pembentangan', 'bentang'), it('penyelesaian', 'selesai'), it('pengalaman'), it('pengumuman')],
    dirs: ['form', 'meaning', 'root', 'meaning'],
    build: (b) => nasal(b, 'pe') + 'an',
    variants: (b) => nasalVariants(b, 'pe', 'an'),
    notes: [
      { en: 'peN-…-an names the process or the act: hantar → penghantaran (delivery), urus → pengurusan (management), selesai → penyelesaian (solution).', ja: 'peN-…-an は過程や行為を表します：hantar → penghantaran（配達）、urus → pengurusan（管理）、selesai → penyelesaian（解決）。' },
      { en: 'It takes the meN- sound changes: terbang → penerbangan (flight), tulis → penulisan (writing).', ja: 'meN- と同じ音の変化：terbang → penerbangan（フライト）、tulis → penulisan（書くこと）。' },
    ],
  },
  perAn: {
    items: [it('perubahan', 'berubah'), it('perniagaan', 'berniaga'), it('perbualan', 'berbual'), it('permainan', 'bermain'), it('percutian', 'bercuti'), it('perjanjian', 'janji'), it('permulaan', 'mula'), it('pertukaran', 'tukar')],
    dirs: ['meaning', 'pick', 'root', 'meaning'],
    notes: [
      { en: 'per-…-an usually goes with a ber- verb: berubah → perubahan (change), bermain → permainan (game), bercuti → percutian (holiday), berbual → perbualan (conversation).', ja: 'per-…-an はふつう ber- 動詞と組になります：berubah → perubahan（変化）、bermain → permainan（ゲーム）、bercuti → percutian（休暇）、berbual → perbualan（会話）。' },
      { en: 'Some come from other words: janji → perjanjian (agreement), mula → permulaan (beginning), tukar → pertukaran (exchange).', ja: 'ほかの語からのものも：janji → perjanjian（契約）、mula → permulaan（始まり）、tukar → pertukaran（交換）。' },
    ],
  },
  akar: {
    items: [],
    dirs: ['pick'],
    families: [
      ['membaca', 'dibaca', 'bacaan'], ['menulis', 'ditulis', 'tulisan', 'penulisan'], ['bermain', 'permainan', 'mainan'], ['menghantar', 'dihantar', 'penghantaran'],
      ['memasak', 'dimasak', 'masakan'], ['memandu', 'pemandu'], ['pengurus', 'pengurusan'], ['tertinggi', 'ketinggian'], ['bercuti', 'percutian'], ['berubah', 'perubahan'],
      ['menjawab', 'jawapan'], ['memilih', 'pilihan'], ['menerima', 'penerima'], ['memanggil', 'dipanggil', 'pemanggil'], ['belajar', 'mengajar', 'pelajar'], ['membeli', 'dibeli', 'belikan'],
    ],
    notes: [
      { en: 'One root, many words. The affix tells you the role: meN- someone does it, di- it is done to the thing, pe- / peN- the person, -an the thing, peN-…-an the process.', ja: '一つの語根から多くの語。接辞が役割を教えます：meN- だれかがする、di- 物がされる、pe- / peN- 人、-an 物、peN-…-an 過程。' },
      { en: 'baca: membaca (read), dibaca (is read), bacaan (reading). ajar: mengajar (teach), belajar (study), pelajar (student).', ja: 'baca：membaca（読む）、dibaca（読まれる）、bacaan（読み物）。ajar：mengajar（教える）、belajar（勉強する）、pelajar（学生）。' },
    ],
  },
};
// The akar part's items: every family member (base = the family's first word).
IMB.akar.items = IMB.akar.families!.flatMap((f) => f.map((w) => it(w)));

export interface ImbQuestion {
  part: ImbPart;
  dir: ImbDir;
  item: ImbItem;
  /** Options: Malay words (form, root, pick, cloze), meaning keys 'w:<word>' (meaning), or sort labels (sort). */
  options: string[];
  answer: number;
  /** The wrong spellings among the options (never spoken). */
  wrong?: string[];
  sentence?: ImbSentence;
  family?: string[];
}

type Rnd = () => number;
const shuffled = <T,>(xs: T[], rnd: Rnd): T[] => {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const distinctBy = <T,>(xs: T[], key: (x: T) => string): T[] => {
  const seen = new Set<string>();
  return xs.filter((x) => (seen.has(key(x)) ? false : (seen.add(key(x)), true)));
};
const glossEn = (w: string) => IMBUHAN_WORDS[w][1];

/** The wrong spellings offered for an item's form (never a live word, never the answer). */
export function wrongSpellings(part: ImbPart, base: string): string[] {
  const P = IMB[part];
  const right = P.build!(base);
  return [...new Set(P.variants!(base))].filter((v) => v !== right && !(v in IMBUHAN_WORDS) && !REAL_LOOKALIKES.has(v)).slice(0, 3);
}

/** Can this item take this kind of question? */
export function fits(part: ImbPart, item: ImbItem, dir: ImbDir): boolean {
  const P = IMB[part];
  if (dir === 'form') return !!(item.base && P.build && P.build(item.base) === item.form && wrongSpellings(part, item.base).length >= 3);
  if (dir === 'root') return !!item.base && P.items.filter((x) => x.base && x.base !== item.base).length >= 3;
  if (dir === 'sort') return !!item.sort;
  if (dir === 'cloze') return !!P.sentences?.some((s) => s.di === item.form);
  if (dir === 'pick' && part === 'akar') return true;
  return true;
}

export function imbQuestion(part: ImbPart, item: ImbItem, dir: ImbDir, rnd: Rnd = Math.random): ImbQuestion {
  const P = IMB[part];
  const others = shuffled(P.items.filter((x) => x.form !== item.form), rnd);
  if (dir === 'form') {
    const wrong = wrongSpellings(part, item.base!);
    const opts = shuffled([item.form, ...wrong], rnd);
    return { part, dir, item, options: opts, answer: opts.indexOf(item.form), wrong };
  }
  if (dir === 'root') {
    const roots = distinctBy(others.filter((x) => x.base && x.base !== item.base), (x) => x.base!).slice(0, 3).map((x) => x.base!);
    const opts = shuffled([item.base!, ...roots], rnd);
    return { part, dir, item, options: opts, answer: opts.indexOf(item.base!) };
  }
  if (dir === 'sort') {
    const opts = P.sorts!.slice();
    return { part, dir, item, options: opts, answer: opts.indexOf(item.sort!) };
  }
  if (dir === 'cloze') {
    const s = shuffled(P.sentences!.filter((x) => x.di === item.form), rnd)[0];
    const opts = shuffled([s.me, s.di], rnd);
    return { part, dir, item, options: opts, answer: opts.indexOf(s.answer === 'me' ? s.me : s.di), sentence: s };
  }
  if (dir === 'pick' && part === 'akar') {
    const family = P.families!.find((f) => f.includes(item.form))!;
    const opts = shuffled(family, rnd);
    return { part, dir, item, options: opts, answer: opts.indexOf(item.form), family };
  }
  // meaning (word → its meaning) and pick (meaning → the word): three others with a different meaning
  const pool = distinctBy(others.filter((x) => glossEn(x.form) !== glossEn(item.form)), (x) => glossEn(x.form)).slice(0, 3);
  if (dir === 'pick') {
    const opts = shuffled([item.form, ...pool.map((x) => x.form)], rnd);
    return { part, dir, item, options: opts, answer: opts.indexOf(item.form) };
  }
  const opts = shuffled([`w:${item.form}`, ...pool.map((x) => `w:${x.form}`)], rnd);
  return { part, dir, item, options: opts, answer: opts.indexOf(`w:${item.form}`) };
}

/** A round of eight on one part: the part's question kinds in turn, each on an item that fits it, items spread out. */
export function imbRound(part: ImbPart, rnd: Rnd = Math.random, n = 8): ImbQuestion[] {
  const P = IMB[part];
  const out: ImbQuestion[] = [];
  let bag: ImbItem[] = [];
  for (let k = 0; out.length < n && k < n * 20; k++) {
    const dir = P.dirs[out.length % P.dirs.length];
    if (!bag.length) bag = shuffled(P.items, rnd);
    const idx = bag.findIndex((x) => fits(part, x, dir) && !out.some((q) => q.item.form === x.form));
    if (idx < 0) {
      bag = [];
      const any = shuffled(P.items.filter((x) => fits(part, x, dir)), rnd)[0];
      if (any) out.push(imbQuestion(part, any, dir, rnd));
      continue;
    }
    out.push(imbQuestion(part, bag.splice(idx, 1)[0], dir, rnd));
  }
  return out;
}

/** The meaning text of 'w:<word>' in the interface language. */
export const imbMeaning = (key: string, lang: string): string => {
  const m = meaningOf(key.replace(/^w:/, ''));
  return lang === 'ja' ? m.ja : m.en;
};

/** Every correct Malay string the trainer shows (words, roots, sentences with the right word in), for the guard in tests. */
export function imbStrings(): string[] {
  const out: string[] = [];
  for (const p of IMB_PARTS) {
    const P = IMB[p];
    for (const x of P.items) out.push(x.form, ...(x.base ? [x.base] : []));
    for (const s of P.sentences ?? []) out.push(s.ms.replace('_____', s.answer === 'me' ? s.me : s.di));
  }
  return out;
}
