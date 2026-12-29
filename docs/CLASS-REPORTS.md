# Students, class records and reports

Sam, 29 Dec 2026: «create a device based profile so say I teach three students two Malay and one English at different levels I can switch profiles for each student
and the profiles can generate a progress report and it also tracks what was done covered and taught, mistakes etc for each session / class as my class report record
(a brief with a detailed option), and a way to export as excel or PDF». The same in Kata-Kata and Hanashishou.

## For the teacher

1. Home → 👥 **Students** → **Add a student**: name, language, first chapter. No teacher mode needed.
2. **Start class** on the student's row. A bar at the top shows whose class it is and for how long. Teach as usual: every screen and class run counts by itself.
3. **End class** on the bar. Add a note and what to do next time, choose Brief or Detailed and the report's language, then PDF or Excel.
4. The student's page (**Classes and reports**) has every class and the progress report.
5. A class in the other app too? On its record press **Add to Kata-Kata / Hanashishou**. The first time you say whose it is; after that it finds the student by itself.

Records live in the browser of this device. **Save a copy of all students** now and then: clearing the browser's data clears them.

## What counts

| | the class record | the student's own progress |
|---|---|---|
| A class run on the big screen, an answer put in (keys 1 to 4, the tiles) | yes | a wrong answer joins their mistakes and comes back in review; a right one changes nothing, because the teacher helped |
| A class run where the teacher only reveals | the words and patterns shown, no answers | no |
| Practice screens used in the class (trainers, today's practice, tests …) | yes | as in any practice |
| Texts, stories, More Malay, the café game | yes | as before (most are practice only) |
| Anything with no class on | no | as before |

A class lesson or a quick class starts recording by itself when a student is in use; on the device's own profile («Me») nothing is recorded unless you press Start class.
A class nobody ended closes itself at the last thing done in it, after 90 minutes. A class in which nothing was done is not kept.

## How it is made

- `src/classrecord/` is **the same files in both apps** (a test in each app checks nothing about the other; copy the folder whole when it changes): the record
  (`format.ts`), the link and file between the apps (`link.ts`), the words (`strings.ts`), the reports as one description (`report.ts`) drawn on screen (`screen.ts`),
  in PDF (`pdf.ts`) and in Excel (`xlsx.ts`). No library: the files have no title, author, company or application in their properties (Sam's rule for files).
  In the PDF, Japanese is drawn with the device's own font as pictures of the letters, with the text under them for search and copying.
- Kata-Kata: `src/core/classlog.ts` (the class being taught, `classes:<slot>`), `src/views/classlog.ts` (which screen counts as what, the bar), `src/core/classitems.ts`
  (a slide's item), `src/core/studentreport.ts`, `src/core/studentscopy.ts`, `src/views/students.ts`. Students are the slots of `src/core/slots.ts`; the device's own learner is
  `me`. A new screen that teaches something: add it to `routeActivity`; a new question outside `recordAnswer` / `logAnswer`: call `classAnswer`.
- `profile.start` holds the chapter a student starts at, by course. Old saves have none and start at 1.
- Between the apps: the class goes after the `#` of the address, which a browser never sends to a server, and holds the student's id (`sid`), never the name. The receiving
  page takes it out of the address at once. On an iPhone, apps opened from the Home Screen keep a storage of their own that a link does not reach: use the class file.
- The ⚑ flag never sends anything of a students screen.
- Tests: `tests/unit/classrecord.test.ts`, `tests/e2e/students.cjs`, the a11y screens `students`, `student`, `class`.

## Draft wording

The Japanese and Malay below are drafts until a native speaker has read them.

| | English | Japanese (draft) | Malay (draft) |
|---|---|---|---|
| `r.class` | Class report | 授業レポート | Laporan kelas |
| `r.progress` | Progress report | 学習レポート | Laporan kemajuan |
| `r.brief` | Brief | 簡易版 | Ringkas |
| `r.detailed` | Detailed | 詳細版 | Terperinci |
| `r.student` | Student | 生徒 | Pelajar |
| `r.date` | Date | 日付 | Tarikh |
| `r.time` | Time | 時間 | Masa |
| `r.length` | Length | 授業時間 | Tempoh |
| `r.min` | {n} min | {n}分 | {n} minit |
| `r.language` | Language | 学習言語 | Bahasa |
| `r.chapters` | Chapters | 課 | Bab |
| `r.chapter` | Chapter {n} | 第{n}課 | Bab {n} |
| `r.answers` | Answers right | 正解 | Jawapan betul |
| `r.of` | {a} of {b} ({p}%) | {b}問中{a}問（{p}%） | {a} daripada {b} ({p}%) |
| `r.done` | What we did | 授業でしたこと | Apa yang kita buat |
| `r.activity` | Activity | 内容 | Aktiviti |
| `r.minutes` | Minutes | 分 | Minit |
| `r.right` | Right | 正解 | Betul |
| `r.taught` | Taught and practised | 学んだこと | Yang dipelajari |
| `r.taught_line` | {w} words, {p} sentence patterns, {g} grammar points | 単語{w}、文型{p}、文法{g} | {w} perkataan, {p} pola ayat, {g} poin tatabahasa |
| `r.words` | Words | 単語 | Perkataan |
| `r.patterns` | Sentence patterns | 文型 | Pola ayat |
| `r.points` | Grammar and texts | 文法・読み物 | Tatabahasa dan teks |
| `r.more` | and {n} more | ほか{n} | dan {n} lagi |
| `r.item` | Item | 項目 | Item |
| `r.meaning` | Meaning or rule | 意味・ポイント | Maksud atau peraturan |
| `r.mistakes` | Mistakes to go over | 復習するまちがい | Kesilapan untuk diulang kaji |
| `r.answered` | Answered | 答え | Jawapan diberi |
| `r.correct` | Right answer | 正しい答え | Jawapan betul |
| `r.times` | Times | 回数 | Kali |
| `r.fixed` | Right later in class | 授業中に正解 | Betul kemudian |
| `r.yes` | yes | ○ | ya |
| `r.dont_know` | (didn’t know) | （わからない） | (tidak tahu) |
| `r.no_mistakes` | No mistakes in this class. | この授業ではまちがいがありませんでした。 | Tiada kesilapan dalam kelas ini. |
| `r.note` | Teacher’s note | 先生のメモ | Nota guru |
| `r.next` | Next time | 次回 | Kelas seterusnya |
| `r.now` | Where things stand | 今の様子 | Kedudukan sekarang |
| `r.level` | Level checks | レベルチェック | Semakan tahap |
| `r.level_one` | Level | レベル | Tahap |
| `r.area` | Area | 分野 | Bidang |
| `r.classes` | Classes | 授業 | Kelas |
| `r.classes_n` | {n} classes, {h} hours | {n}回、{h}時間 | {n} kelas, {h} jam |
| `r.no_classes` | No class recorded yet. | まだ授業の記録がありません。 | Belum ada kelas direkodkan. |
| `r.next_steps` | Next steps | 次にすること | Langkah seterusnya |
| `r.by_chapter` | Progress by chapter | 課ごとの進み方 | Kemajuan mengikut bab |
| `r.self` | Practice and records in this app | このアプリでの学習 | Latihan dalam aplikasi ini |
| `r.page` | Page {n} of {m} | {n} / {m} ページ | Halaman {n} daripada {m} |
| `r.app` | App | アプリ | Aplikasi |
| `r.result` | Result | 結果 | Keputusan |
| `r.words_known` | Words known | 覚えた単語 | Perkataan diketahui |
| `r.chapter_now` | Chapter now | 今の課 | Bab sekarang |
| `r.minutes_week` | Minutes of practice this week | 今週の学習（分） | Minit latihan minggu ini |
| `r.streak` | Days in a row | 連続日数 | Hari berturut-turut |
| `r.steps_done` | Steps done | できた項目 | Langkah selesai |
| `n.sedia` | Finish the class preparation of chapter {n}: {a} of {b} done. | 第{n}課の予習を終える：{b}のうち{a}できました。 | Habiskan persediaan kelas bab {n}: {a} daripada {b} siap. |
| `n.dialogue` | Play the dialogue of chapter {n} again, with {k} of {b} replies right. | 第{n}課の会話をもう一度：{b}問のうち{k}問正解をめざす。 | Ulang dialog bab {n}, dengan {k} daripada {b} jawapan betul. |
| `n.chapter` | Learn the rest of chapter {n}: {k} words to go. | 第{n}課の残りの単語を覚える：あと{k}語。 | Pelajari baki bab {n}: {k} perkataan lagi. |
| `n.stretch` | Try the harder part of chapter {n}: it is open. | 第{n}課の発展にちょうせんする。 | Cuba bahagian lanjutan bab {n}: sudah dibuka. |
| `n.mistakes` | Go over the {n} mistakes. | まちがい{n}件を復習する。 | Ulang kaji {n} kesilapan. |
| `n.due` | Do Review: {n} words are waiting. | 復習をする：{n}語が待っています。 | Buat ulang kaji: {n} perkataan sedang menunggu. |
| `n.daily` | Practise a few minutes every day. | 毎日数分練習する。 | Berlatih beberapa minit setiap hari. |
| `k.words` | Words | 単語 | Perkataan |
| `k.patterns` | Sentence patterns | 文型 | Pola ayat |
| `k.grammar` | Grammar | 文法 | Tatabahasa |
| `k.drill` | Drill | ドリル | Latih tubi |
| `k.dialogue` | Dialogue | 会話 | Dialog |
| `k.reading` | Reading | 読解 | Bacaan |
| `k.story` | Story | 物語 | Cerita |
| `k.talk` | Free talk | 自由会話 | Perbualan bebas |
| `k.episode` | Conversation scene | 会話シーン | Babak perbualan |
| `k.roleplay` | Role-play | ロールプレイ | Lakonan |
| `k.game` | Game | ゲーム | Permainan |
| `k.exam` | Test practice | 試験練習 | Latihan ujian |
| `k.check` | Level check | レベルチェック | Semakan tahap |
| `k.review` | Review | 復習 | Ulang kaji |
| `k.practice` | Practice | 練習 | Latihan |
| `k.quick` | Quick class | クイック授業 | Kelas pantas |
| `k.other` | Other | その他 | Lain-lain |
| `l.en` | English | 英語 | Bahasa Inggeris |
| `l.ja` | Japanese | 日本語 | Bahasa Jepun |
| `l.ms` | Malay | マレー語 | Bahasa Melayu |
| `s.title` | Students | 生徒 | Pelajar |
| `s.lead` | One device, several students. Each has their own progress, mistakes and class records. They stay on this device. | 1台で複数の生徒が使えます。進み方、まちがい、授業の記録は生徒ごとに分かれ、この端末の中だけに残ります。 | Satu peranti, beberapa pelajar. Kemajuan, kesilapan dan rekod kelas setiap pelajar berasingan dan kekal pada peranti ini. |
| `s.me` | Me | 自分 | Saya |
| `s.on_now` | In use | 使用中 | Sedang digunakan |
| `s.switch` | Switch to {name} | {name}に切りかえる | Tukar kepada {name} |
| `s.switched` | Now {name} | {name}に切りかえました | Sekarang {name} |
| `s.add` | Add a student | 生徒を追加 | Tambah pelajar |
| `s.name` | Name | 名前 | Nama |
| `s.learning` | Learning | 学習言語 | Belajar |
| `s.start_at` | Start at | 始める課 | Mula dari |
| `s.start_level` | Level | レベル | Tahap |
| `s.save` | Save | 保存 | Simpan |
| `s.cancel` | Cancel | キャンセル | Batal |
| `s.close` | Close | 閉じる | Tutup |
| `s.rename` | Change name | 名前を変える | Tukar nama |
| `s.delete` | Delete student | 生徒を削除 | Padam pelajar |
| `s.delete_ask` | Delete {name}, with their progress and {n} class records, from this device? This can’t be undone. | {name}の進み方と授業の記録{n}件をこの端末から削除しますか。元に戻せません。 | Padam {name}, bersama kemajuan dan {n} rekod kelas, daripada peranti ini? Tindakan ini tidak boleh dibuat asal. |
| `s.last` | Last class {date} | 前回の授業 {date} | Kelas terakhir {date} |
| `s.none_yet` | No class yet | 授業はまだありません | Belum ada kelas |
| `s.records` | Classes and reports | 授業とレポート | Kelas dan laporan |
| `s.backup` | Save a copy of all students | すべての生徒のコピーを保存 | Simpan salinan semua pelajar |
| `s.restore` | Load a copy | コピーを読みこむ | Muat salinan |
| `s.backup_note` | A browser can clear its storage. Save a copy now and then. | ブラウザーは保存内容を消すことがあります。ときどきコピーを保存してください。 | Pelayar boleh memadam storannya. Simpan salinan dari semasa ke semasa. |
| `s.restored` | {n} students loaded | 生徒{n}人を読みこみました | {n} pelajar dimuatkan |
| `s.bad_file` | That file can’t be read here. | このファイルは読みこめません。 | Fail itu tidak dapat dibaca di sini. |
| `c.start` | Start class | 授業を始める | Mulakan kelas |
| `c.start_for` | Start a class with {name} | {name}の授業を始める | Mulakan kelas dengan {name} |
| `c.end` | End class | 授業を終える | Tamatkan kelas |
| `c.on` | Class | 授業中 | Kelas |
| `c.started` | Recording the class for {name} | {name}の授業を記録しています | Merekod kelas untuk {name} |
| `c.saved` | Class saved | 授業を保存しました | Kelas disimpan |
| `c.nothing` | Nothing was done in that class, so there is no record. | 授業の記録がないので、保存しませんでした。 | Tiada apa-apa dibuat dalam kelas itu, jadi tiada rekod. |
| `c.switch_ends` | End the class with {name} first? | 先に{name}の授業を終えますか。 | Tamatkan kelas dengan {name} dahulu? |
| `c.note_ph` | What you noticed | 気づいたこと | Apa yang anda perhatikan |
| `c.next_ph` | What to do next time | 次回すること | Apa yang perlu dibuat nanti |
| `c.excel` | Excel | Excel | Excel |
| `c.pdf` | PDF | PDF | PDF |
| `c.report_lang` | Report language | レポートの言語 | Bahasa laporan |
| `c.export` | Save or share | 保存・共有 | Simpan atau kongsi |
| `c.making` | Making the file… | ファイルを作成中… | Sedang menyediakan fail… |
| `c.failed` | The file could not be made. | ファイルを作れませんでした。 | Fail tidak dapat disediakan. |
| `c.move` | Move to another student | 別の生徒に移す | Pindah kepada pelajar lain |
| `c.delete` | Delete this class | この授業を削除 | Padam kelas ini |
| `c.delete_ask` | Delete this class record? This can’t be undone. | この授業の記録を削除しますか。元に戻せません。 | Padam rekod kelas ini? Tindakan ini tidak boleh dibuat asal. |
| `c.empty` | No classes yet. Tap “Start class”, teach as usual, then “End class”. | まだ授業がありません。「授業を始める」を押し、いつもどおり教えて、「授業を終える」を押してください。 | Belum ada kelas. Tekan “Mulakan kelas”, ajar seperti biasa, kemudian “Tamatkan kelas”. |
| `x.send` | Add to {app} | {app}に追加 | Tambah ke {app} |
| `x.file` | Save as a class file | 授業ファイルとして保存 | Simpan sebagai fail kelas |
| `x.open_file` | Add a class file | 授業ファイルを追加 | Tambah fail kelas |
| `x.arrived` | A class from {app} | {app}からの授業 | Kelas daripada {app} |
| `x.arrived_n` | {n} classes from {app} | {app}からの授業{n}件 | {n} kelas daripada {app} |
| `x.whose` | Whose class is it? | だれの授業ですか。 | Kelas siapa? |
| `x.add_to` | Add to {name} | {name}に追加 | Tambah kepada {name} |
| `x.new` | New student | 新しい生徒 | Pelajar baharu |
| `x.added` | Added to {name} | {name}に追加しました | Ditambah kepada {name} |
| `x.help` | The student is asked for once. After that, classes from {app} find them by themselves. | 生徒を選ぶのは最初の1回だけです。次からは{app}の授業が自動で入ります。 | Pelajar dipilih sekali sahaja. Selepas itu kelas daripada {app} masuk sendiri. |
