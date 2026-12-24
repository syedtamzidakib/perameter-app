/* Every tool: id, group, name, what it does, joke on the tile, joke inside, search words, icon.
   To change a joke, edit it here. */
(function () {
  'use strict';
  const GROUPS = [['study', 'Study'], ['write', 'Writing'], ['pdf', 'PDF'], ['photo', 'Photo and QR'], ['money', 'Money and daily life']];
  const T = [
    ['gpa', 'study', 'GPA and CGPA', 'Work out this result and what you need next.', 'Result ami bole dicchi. Basay bolar dayitto tomar.', 'Calculator thik e ache. Duibar check korsi. Sorry.', 'grade result ssc hsc semester', 'M4 20V10M10 20V4M16 20v-7M21 20H3'],
    ['attendance', 'study', 'Attendance', 'See how many classes you can miss, or have to attend.', 'Koyta class miss dewa jabe, legally.', 'Proxy er hishab ekhane nai. Oita tomar bondhu jane.', 'class bunk percent 75', 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4'],
    ['marks', 'study', 'Marks needed', 'Find the score you need in the final, or a percentage.', 'Final e koto lagbe? Boshe pore dekho.', '100 te 104 lagle bujhba, plan B er time.', 'percentage final exam score calculator', 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01'],
    ['flashcards', 'study', 'Flashcards', 'Make question cards and test yourself.', 'Mukhosto bidda, digital version.', '“Pore porbo” bole kono button nai. Khujeo labh nai.', 'memorise quiz cards question', 'M3 8h13v12H3zM7 8V4h14v12h-5M7 14h5'],
    ['focus', 'study', 'Focus timer', 'Study for a while, rest for a while.', '25 minute phone chara. Paro kina dekhi.', 'Break 5 minute er. 5 ghontar na.', 'pomodoro clock stopwatch break', 'M12 7a7 7 0 1 0 .01 0zM12 14V10M9 3h6M12 3v4'],
    ['groups', 'study', 'Group maker', 'Split names into random groups, or pick one person.', 'Jar shathe porte chao na, tar shathei porba.', 'Ami random. Amar upor rag koro na.', 'team random picker lottery', 'M8 10a3 3 0 1 0-.01 0zM16 10a3 3 0 1 0-.01 0zM3 19c0-3 2-5 5-5s5 2 5 5M14 14.500c4-1 7 1 7 4.500'],

    ['cover', 'write', 'Cover page', 'Fill in the details and get a print-ready A4 page.', 'Teacher ei ekta page e pura poren.', 'Cover page 10 e 10. Bhitore ki ache, seta tomar ar teacher er bepar.', 'assignment lab report front', 'M5 3h14v18H5zM9 8h6M8 12h8M9 17h6'],
    ['cv', 'write', 'CV maker', 'Fill in the boxes and get a clean PDF.', 'Hobby te “gardening” likhba na, please.', '“MS Word expert” mane font change korte paro, tai na?', 'resume job biodata', 'M5 3h14v18H5zM9 9a2 2 0 1 0 .01 0zM13 8h4M13 11h4M8 15h8M8 18h6'],
    ['cite', 'write', 'Citation maker', 'Write your sources in APA or MLA style.', '“Google theke nisi” kono reference na.', 'Wikipedia ke cite korle teacher er dirghoshash shona jay.', 'reference bibliography apa mla source', 'M5 7h5v5c0 3-1 4-4 5M14 7h5v5c0 3-1 4-4 5'],
    ['notes', 'write', 'Notes', 'Write things down. They save by themselves.', 'Class note? Bondhur ta copy korar jayga.', 'Likhe rakho. Matha already full.', 'text write memo', 'M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h5'],
    ['words', 'write', 'Word counter', 'Count words and characters, or change the letter case.', '1000 word er essay, 300 word er idea.', '“Very very very” likhe word barano dhora pore.', 'character count essay uppercase', 'M4 6h16M4 11h16M4 16h7M15 15v5M18 15v5M13.500 16.500h6'],

    ['merge', 'pdf', 'Join PDFs', 'Put several files into one. They’re joined from top to bottom.', 'Group project: member 5 jon, PDF 5 ta, kaj kore 1 jon.', 'Group er shobai jodi eto shohoje ek hoto!', 'merge combine', 'M4 3h9v9H4zM11 12h9v9h-9zM16 5v4M14 7h4'],
    ['extract', 'pdf', 'Keep or remove pages', 'Tap the pages you want. Your original file isn’t changed.', 'Boi 400 page er, syllabus 6 page er.', 'Baki page gula naki “exam e ashbe na”. Tarpor exam e ashlo.', 'split delete take out extract', 'M5 3h9l5 5v13H5zM14 3v5h5M9 15h6'],
    ['rotate', 'pdf', 'Rotate pages', 'Fix sideways or upside-down scans.', 'Ghar baka korar cheye eta shohoj.', 'Shob class e ekjon thake je ulta scan kore. Ke seta na janle, seta tumi.', 'turn sideways', 'M5 11a7 7 0 1 1 2 6M5 5v6h6'],
    ['numbers', 'pdf', 'Page numbers', 'Add a number to the bottom of every page.', 'Page ultapalta hoile ar kanna na.', '“Sir, page 7 ta kothay?” ei din shesh.', 'numbering add', 'M5 3h14v18H5zM9 8h6M9 12h6M11 18l1.500-1.500V20'],
    ['images-pdf', 'pdf', 'Photos to PDF', 'Turn photos of your work into one file, with a scanned look if you like.', 'Last bench theke tola board er chobi, ekhon PDF.', 'Submit korar age dekho selfie dhuke geche kina. Teacher er oita dorkar nai.', 'scan image camera jpg', 'M3 7h4l2-3h6l2 3h4v13H3zM12 16.500a3.500 3.500 0 1 0-.01 0z'],

    ['photo', 'photo', 'Resize a photo', 'Get the exact size, format or KB a form asks for.', 'KB komate pari. Chuler cut thik korte pari na.', '100 KB er niche keno? Keu jane na. Form nijeo na.', 'compress passport signature jpg png webp convert', 'M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6'],
    ['qr', 'photo', 'QR code', 'Make a QR code for a link, some text or your Wi-Fi.', 'Basar Wi-Fi password ar bolte hobe na.', 'Scan korle taka ashe na. Ami o try korsi.', 'wifi link barcode', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6M17 17h.01'],

    ['spend', 'money', 'Spending', 'Write down what you spend and see where it went.', 'Mash er 5 tarikh. Taka kothay gelo?', 'Fuchka alada category hoya uchit chilo.', 'expense budget taka money tracker', 'M3 7h18v12H3zM3 11h18M7 15h4'],
    ['split', 'money', 'Split a bill', 'Enter who paid. See who owes whom.', '“Kalke dibo” er digital proman.', 'Bondhutto ek jinish. 340 taka arek jinish.', 'mess share bill friends owe', 'M12 3v18M5 7h4M15 7h4M4 12h5M15 12h5M5 17h4M15 17h4'],
    ['age', 'money', 'Age', 'Your exact age on any date, for form fill-up.', 'Form e lagbe. Biye barite na bolleo cholbe.', 'Boyosh barse. CGPA o jodi barto.', 'birthday date of birth years', 'M5 20h14v-7H5zM5 16h14M9 13V9M15 13V9M9 6V5M15 6V5'],
    ['units', 'money', 'Unit converter', 'Length, weight, area, temperature and more.', 'Feet, meter, katha. Shobar nijer hishab.', 'Physics e unit likhte bhulla number kata. Amar dosh na.', 'convert kg cm inch bigha katha celsius', 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4']
  ];
  window.Catalog = {
    GROUPS,
    TOOLS: T.map(t => ({ id: t[0], group: t[1], name: t[2], about: t[3], jokes: [t[4], t[5]], words: t[6], icon: t[7] })),
    get: id => window.Catalog.TOOLS.find(t => t.id === id)
  };
})();
