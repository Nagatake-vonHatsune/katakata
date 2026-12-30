# Students, class records and reports

Sam, 29 Dec 2026: «create a device based profile so say I teach three students two Malay and one English at different levels I can switch profiles for each student
and the profiles can generate a progress report and it also tracks what was done covered and taught, mistakes etc for each session / class as my class report record
(a brief with a detailed option), and a way to export as excel or PDF». The same in Kata-Kata and Hanashishou.

## For the teacher

1. Home → 👥 **Students** → **Add a student**: name, language, first chapter. No teacher mode needed. After that 👤 on Home says whose turn it is: tap it, then tap another
   student, and Home is theirs (Sam, 30 Dec 2026: «Add the quick switch»). If a class is on, it asks to end it first, so the record stays with its own student.
2. **Start class** on the student's row. A bar at the top shows whose class it is and for how long. Teach as usual: every screen and class run counts by itself.
3. **End class** on the bar. Add a note and what to do next time, choose Brief or Detailed and the report's language, then PDF or Excel.
4. The student's page (**Classes and reports**) has every class and the progress report.
5. A class in the other app too? On its record press **Add to Kata-Kata / Hanashishou**. The first time you say whose it is; after that it finds the student by itself.

Records live in the browser of this device: clearing the browser's data clears them. After a class, its page says when it is in no saved copy yet, with a button that saves
**a copy of all students** there and then.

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

## The reminder to save a copy

Sam, 30 Dec 2026: «Add the backup reminder».

- A card on a class's page and on the list of students says how many classes are in no saved copy yet, with **Save a copy of all students** on it. Saving (or sharing) the copy ends it;
  closing the share sheet does not. A class whose note is changed after the copy counts again. It never stands in the way of ending a class, the note or the report.
- Only the classes taught in this app count: one that came over from the other app is in that app's own copy. A device without students never sees it.
- The list says when the last copy was saved. Whether the file is still where it was put, the app cannot know.
- `src/classrecord/copied.ts` (the same in both apps): what the last copy held is kept on the device as a fingerprint of each class (`students-copied`). The weekly
  backup banner on Home counts a copy of all students as a backup too, and on a device with students it leads to that page.

## Homework sets

Sam, 29 Dec 2026: «And add homework sets».

- On a class's page: a set from that class's mistakes. On the student's page: a set from the mistakes of all their classes. Mistakes put right later in the class are left out;
  at most 12 mistakes, the most often missed first. One language to a set: the one taught last.
- Each mistake gives up to two questions: first to recognise it (choose, fill the gap with what was said in class as the other option, or put the words in order), then to
  produce it (write it from its meaning, or put the class's mistake right).
- **Worksheet (PDF)**: numbered questions with lines to write on, and the answers on the last page. **Send to the student**: a link that opens the set in the app on the student's own
  phone, also if they have never opened the app. **Do it here**: the same set on this device.
- The student sees their score, can do the missed ones again, and can send the result to the teacher as a line of text. Nothing of it is saved or sent by itself.
- The link holds the questions and answers after the `#`, and no name or student id. The questions are made from the class record alone (`src/classrecord/homework.ts`, drawn by
  `homeworkscreen.ts`), so a set needs nothing of the teacher's device. Tests: `tests/unit/homework.test.ts` and the students screen test.

## How it is made

- `src/classrecord/` is **the same files in both apps** (a test in each app checks nothing about the other; copy the folder whole when it changes): the record
  (`format.ts`), the link and file between the apps (`link.ts`), the words (`strings.ts`), the reports as one description (`report.ts`) drawn on screen (`screen.ts`),
  in PDF (`pdf.ts`) and in Excel (`xlsx.ts`), and the homework (`homework.ts`, `homeworkscreen.ts`). No library: the files have no title, author, company or application in their properties (Sam's rule for files).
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
| `r.level_now` | Level now | 今のレベル | Tahap sekarang |
| `r.talks` | Conversations finished | 終えた会話 | Perbualan selesai |
| `r.scenes` | Scenes finished | 終えたシーン | Babak selesai |
| `r.practice_all` | Practice so far (minutes) | これまでの学習（分） | Latihan setakat ini (minit) |
| `r.deck` | Words collected | 集めた単語 | Perkataan dikumpul |
| `r.by_topic` | Conversations by topic | トピックごとの会話 | Perbualan mengikut topik |
| `r.topic` | Topic | トピック | Topik |
| `r.tests` | Test practice | 試験練習 | Latihan ujian |
| `n.sedia` | Finish the class preparation of chapter {n}: {a} of {b} done. | 第{n}課の予習を終える：{b}のうち{a}できました。 | Habiskan persediaan kelas bab {n}: {a} daripada {b} siap. |
| `n.dialogue` | Play the dialogue of chapter {n} again, with {k} of {b} replies right. | 第{n}課の会話をもう一度：{b}問のうち{k}問正解をめざす。 | Ulang dialog bab {n}, dengan {k} daripada {b} jawapan betul. |
| `n.chapter` | Learn the rest of chapter {n}: {k} words to go. | 第{n}課の残りの単語を覚える：あと{k}語。 | Pelajari baki bab {n}: {k} perkataan lagi. |
| `n.stretch` | Try the harder part of chapter {n}: it is open. | 第{n}課の発展にちょうせんする。 | Cuba bahagian lanjutan bab {n}: sudah dibuka. |
| `n.mistakes` | Go over the {n} mistakes. | まちがい{n}件を復習する。 | Ulang kaji {n} kesilapan. |
| `n.due` | Do Review: {n} words are waiting. | 復習をする：{n}語が待っています。 | Buat ulang kaji: {n} perkataan sedang menunggu. |
| `n.redo` | Do «Redo my mistakes»: {n} are waiting. | 「まちがい直し」をする：{n}件が待っています。 | Buat «Ulang kesilapan saya»: {n} sedang menunggu. |
| `n.check` | Take the Level Check, to know where to start. | レベルチェックを受けて、始めるところを決める。 | Buat Semakan Tahap untuk tahu di mana hendak bermula. |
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
| `b.unsaved` | Classes not in a saved copy yet: {n} | まだコピーに入っていない授業：{n}件 | Kelas yang belum ada dalam salinan: {n} |
| `b.why` | They are only in this browser. If its data is cleared, they are lost. | 記録はこのブラウザーの中にしかありません。ブラウザーのデータを消すと、記録もなくなります。 | Rekodnya hanya ada dalam pelayar ini. Jika data pelayar dipadam, rekod itu akan hilang. |
| `b.done` | Copy saved. All your classes are in it. | コピーを保存しました。すべての授業が入っています。 | Salinan disimpan. Semua kelas anda ada di dalamnya. |
| `b.last` | Last copy: {date} | 前回のコピー：{date} | Salinan terakhir: {date} |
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
| `c.sure` | Are you sure? | よろしいですか。 | Anda pasti? |
| `h.title` | Homework | 宿題 | Kerja rumah |
| `h.make` | Homework from these mistakes | まちがいから作る宿題 | Kerja rumah daripada kesilapan ini |
| `h.about` | {n} mistakes to practise. Print the sheet (its answers are on the last page), or send the link: the student opens it on their own phone. | 練習するまちがいは{n}件です。プリントを印刷するか（答えは最後のページ）、リンクを送ってください。生徒は自分のスマホで開けます。 | {n} kesilapan untuk dilatih. Cetak helaian (jawapan di halaman akhir), atau hantar pautan: pelajar membukanya di telefon sendiri. |
| `h.sheet` | Worksheet | プリント | Helaian kerja |
| `h.send` | Send to the student | 生徒に送る | Hantar kepada pelajar |
| `h.try` | Do it here | ここでやってみる | Buat di sini |
| `h.copied` | Link copied | リンクをコピーしました | Pautan disalin |
| `h.copied_text` | Copied | コピーしました | Disalin |
| `h.message` | Homework from our class | 授業の宿題です | Kerja rumah daripada kelas kita |
| `h.none` | No mistakes left to practise. | 練習するまちがいはありません。 | Tiada kesilapan untuk dilatih. |
| `h.bad` | This homework link can’t be read. Ask your teacher for a new one. | この宿題のリンクは読みこめません。先生に新しいリンクをもらってください。 | Pautan kerja rumah ini tidak dapat dibaca. Minta pautan baharu daripada guru anda. |
| `h.part1` | Choose, or put the words in order | 選ぶ・並べかえる | Pilih, atau susun perkataan |
| `h.part2` | Write in {lang} | {lang}で書く | Tulis dalam {lang} |
| `h.key` | Answers | 答え | Jawapan |
| `h.which` | Which one is right? | 正しいのはどれですか。 | Yang mana betul? |
| `h.choose` | Choose the right one | 正しいものを選ぶ | Pilih yang betul |
| `h.order` | Put the words in order | 言葉を並べかえる | Susun perkataan |
| `h.write` | Write | 書く | Tulis |
| `h.fix` | Put this right | 正しく直す | Betulkan |
| `h.write_say` | Write it or say it in {lang}, then look | {lang}で書くか言ってから、答えを見る | Tulis atau sebut dalam {lang}, kemudian lihat |
| `h.fix_say` | There is a mistake here. Put it right, then look | まちがいがあります。直してから、答えを見る | Ada kesilapan di sini. Betulkan, kemudian lihat |
| `h.show` | Show the answer | 答えを見る | Tunjukkan jawapan |
| `h.check` | Check | 確認する | Semak |
| `h.next` | Next | 次へ | Seterusnya |
| `h.listen` | Listen | 聞く | Dengar |
| `h.right` | Right | 正解 | Betul |
| `h.wrong` | Not quite | おしい | Belum tepat |
| `h.knew` | I got it | できた | Saya dapat |
| `h.not_yet` | Not yet | まだ | Belum lagi |
| `h.done` | Done: {a} of {b} right | 終わり：{b}問中{a}問正解 | Siap: {a} daripada {b} betul |
| `h.over` | To go over | 復習するもの | Untuk diulang kaji |
| `h.again` | Do the {n} missed ones again | まちがえた{n}問をもう一度 | Buat semula {n} yang salah |
| `h.tell` | Send my result to my teacher | 結果を先生に送る | Hantar keputusan kepada guru |
| `h.result` | Homework of {date}: {a} of {b} right. | {date}の宿題：{b}問中{a}問正解。 | Kerja rumah {date}: {a} daripada {b} betul. |
| `h.go_over` | To go over: {x} | 復習するもの：{x} | Untuk diulang kaji: {x} |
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
