/* Every tool: id, group, name, what it does, two jokes, search words, icon.
   To change a joke, edit it here. */
(function () {
  'use strict';
  const GROUPS = [['study', 'Study pera'], ['write', 'Writing pera'], ['pdf', 'PDF pera'], ['photo', 'Photo and QR pera'], ['money', 'Taka pera']];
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
    ['clear', 'photo', 'Clear up a photo', 'Make a blurry WhatsApp photo or screenshot larger and clearer.', 'WhatsApp chobi ke khaise. Ami ektu ferot anlam.', 'Jhapsha chobi, porishkar jhamela.', 'enhance upscale resolution quality blur unblur sharpen face hd whatsapp screenshot noise zoom', 'M3 6h12v14H3zM3 16l4-4 5 5M19 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z'],
    ['qr', 'photo', 'QR code', 'Make a QR code for a link, some text or your Wi-Fi.', 'Basar Wi-Fi password ar bolte hobe na.', 'Scan korle taka ashe na. Ami o try korsi.', 'wifi link barcode', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v6h-6M17 17h.01'],

    ['spend', 'money', 'Spending', 'Write down what you spend and see where it went.', 'Mash er 5 tarikh. Taka kothay gelo?', 'Fuchka alada category hoya uchit chilo.', 'expense budget taka money tracker', 'M3 7h18v12H3zM3 11h18M7 15h4'],
    ['split', 'money', 'Split a bill', 'Enter who paid. See who owes whom.', '“Kalke dibo” er digital proman.', 'Bondhutto ek jinish. 340 taka arek jinish.', 'mess share bill friends owe', 'M12 3v18M5 7h4M15 7h4M4 12h5M15 12h5M5 17h4M15 17h4'],
    ['age', 'money', 'Age', 'Your exact age on any date, for form fill-up.', 'Form e lagbe. Biye barite na bolleo cholbe.', 'Boyosh barse. CGPA o jodi barto.', 'birthday date of birth years', 'M5 20h14v-7H5zM5 16h14M9 13V9M15 13V9M9 6V5M15 6V5'],
    ['units', 'money', 'Unit converter', 'Length, weight, area, temperature and more.', 'Feet, meter, katha. Shobar nijer hishab.', 'Physics e unit likhte bhulla number kata. Amar dosh na.', 'convert kg cm inch bigha katha celsius', 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4']
  ];
  /* More jokes for each tool. They're mixed with the two above and shown at random. Add as many as you like. */
  const MORE = {
    gpa: ['Pasher bashar chele koto paise, oita ei app jane na.', 'CGPA bare aste, kome jet er speed e.', 'Aunty jiggesh korar age nijei jene nao.', '“Next semester theke serious.” Season 6, episode 1.', 'Calculator er matha thanda. Tomar tao thanda rakho.', 'Ekta A+ er jonno koto cha sacrifice hoise, seta o likha uchit.'],
    attendance: ['Shokal 8 tar class. Ghum bole, “ar 5 minute”.', '“Sir, jam chilo.” Bari campus er pashe.', 'Bristi porle attendance er o chuti lage.', 'Class e chila, naki shudhu bag ta chilo?', 'Last bench o attendance er moddhe pore. Chinta nai.', 'Roll call er shomoy ek dour. Olympic er proshtuti.'],
    marks: ['“Sir, 1 ta number den.” Shobcheye purono prarthona.', 'Class test ke halka nisila. Ekhon she tomake halka nicche.', 'Ongko shohoj. Pora ta baki.', 'Target 80, proshtuti 8 minute er.', 'Number kom lagle bhalo. Beshi lagle cha banao, boshe poro.', 'Exam er ager raat e shobai scientist.'],
    flashcards: ['Card ulta na dekhe answer dao. Ami kintu dekhtesi.', '“Eta to jantam.” Ha, answer dekhar por shobai jane.', 'Gaan er lyrics mone thake, formula keno thake na?', 'Matha hang korle restart button nai. Pani khao.', 'Ekta card baar baar ashtese? She tomake miss kore.', 'Card banaite 2 ghonta, porte 2 minute. Balance.'],
    focus: ['Phone ta ulta kore rakho. Na, abar dekho na.', '“Ekta reel dekhe porte boshi.” Shondha hoye gelo.', 'Porte boshlei ghor gochhate mon chay. Rohoshsho.', 'Fridge e notun kichu nai. 10 minute age o chilo na.', 'Timer cholche. Tumi o cholo.', 'Table e boshcho, ordhek kaj shesh. Baki ordhek ta pora.'],
    groups: ['Group e 5 jon. Google Doc e online 1 jon.', '“Ami slide er design ta dekhbo.” Tarpor ar dekha jay nai.', 'Best friend alada group e? Bondhutto er porikkha.', 'Jar nam uthse, she ekhon washroom e jabe.', 'Group chat er naam thik korte 3 din, kaj korte 3 ghonta.', 'Lottery te kokhono jito nai? Presentation e jitba.'],

    cover: ['Bhitorer page gula ekhono loading.', 'Assignment ta bondhur, cover page ta tomar.', 'Teacher er naam er banan duibar dekho. Bishash koro.', 'Submission kal. Cover page aj. Baki ta raat e.', 'Cover shundor hoile confidence bare 50%.', 'Course code bhul dile assignment onno department e chole jabe.'],
    cv: ['“Hard working” likhso. Ma ke jiggesh kore dekhi?', 'Experience chai 5 bochor er. Boyosh 22.', '“Team player” mane PUBG squad na.', 'Email ta coolboy_rocky thakle age bodlao.', 'Mama chacha lagbe na, age CV ta thik koro.', 'Skill e “fast learner”, driving shikhtese 3 bochor dhore.'],
    cite: ['“Source: trust me bhai” APA style e nai.', 'Reference list lomba hoile teacher khushi. Tumi klanto.', 'Copy korle chor, cite korle researcher.', 'Comma ta koi boshbe, eta niye PhD kora jay.', 'Boi ta poro nai, cite korso. Boi mone koshto paise.', 'Facebook post o ekta source. Bhalo source na.'],
    notes: ['Bazar er list o likhte paro. Ami judge kori na.', '“Mone thakbe” boltese jei manush, tar kichu mone thake na.', 'Raat 2 tar idea, shokal e porle hashi pay.', 'Sir er lecture er speed, amar typing er speed. Match draw.', 'Khata harabe, kolom harabe. Note thakbe.', 'Heading shundor. Nicher ta “pore likhbo”.'],
    words: ['Aro 12 word lagbe. “In conclusion” 2 ta word.', 'Minimum 500 word. Tomar ase 499. Jibon.', 'Font size barale word bare na. Try korse shobai.', '“Due to the fact that” mane “because”. Tobe 5 word.', 'Bhumika 400 word, mul kotha 40.', 'Teacher o ei counter e i mapen. Shabdhan.'],

    merge: ['final.pdf, final2.pdf, final_final.pdf. Shob ek kore dilam.', 'Ek PDF e shanti. 14 ta PDF e pera.', 'Kar page koi, seta niye group e jhogra kom hobe.', 'Biryani te aloo ar PDF e page. Milleo moja.', 'Submit er 5 minute age join kortese? Swagotom.', 'Age upor niche dekhe nao. Conclusion diye shuru korle bipod.'],
    extract: ['Suggestion er page rakho. Baki ta kopal.', 'Page kom, tension kom. Science proved na, tobu.', 'Bhul page scan korso? Keu jane na. Ami o bhule gelam.', '“Advertisement” er page e keno roll number likhso?', 'Boi er ojon komlo, bag er na.', 'Oi ekta khali page. Shob PDF e thake. Keno, keu jane na.'],
    rotate: ['Ghar er bytha komanor free chikitsha.', 'Phone ulta kore PDF pora ekta exercise chilo.', 'Scanner er dosh. Tomar na. Bolsi to.', 'PDF ta gorom er dupur er moto shuye chilo. Uthailam.', 'Right e ghurao. Na, onno right.', 'Prithibi ghure, PDF o ghure. Shobai busy.'],
    numbers: ['Print er por page ure gele number i bhorsha.', '1, 2, 3. Eto shohoj math ar pabe na.', 'Page 13 niye bhoy nai. Viva niye thakle thakte pare.', 'Number dilam page e. Exam er number ta teacher er hate.', 'Page er o ekta porichoy lage.', '“Page 47 te lekha ase” bolle ekhon khuje pabe.'],
    'images-pdf': ['Hater lekha doctor er moto? PDF e o doctor er moto thakbe.', 'Alo te chobi tolo. Ghorer light off kore na.', 'Board er chobi 200 ta. Pora hoise 0 ta.', 'Scanner er dokan ektu mon kharap korbe.', 'Angul ta chobir moddhe ashche. Hi, angul.', 'Khata te cha er daag? Eta “antique” look.'],

    photo: ['Passport photo te shobai ektu obak. Keno, keu jane na.', 'Form bole 100 KB, photo bole 8 MB. Jhogra mitailam.', 'Signature ta chhoto hoise, tomar daam na.', 'Hasho. Na, form er photo te hasha nishedh.', '300 × 300 e pura personality dhore na. Jani.', 'Website bolbe “invalid size”. Ei bar bolbe na, asha kori.'],
    clear: ['Group photo te tomar chokh bondho? Oita thik hobe na.', '“HD te pathao” bolleo keu pathay na.', 'Zoom kore dekho. Ha, oita i tumi.', 'Screenshot er screenshot er screenshot. Koto ager jinish?', '144p jibon theke 1080p shopno.', 'CID er moto “enhance” bolte paro. Kaj ami korbo.'],
    qr: ['Mehman ashe, age Wi-Fi chay, pore pani.', 'Dekhte pixel er khichuri, kintu kaj kore.', 'Neighbour ke dekhaio na. Net slow hobe.', 'Scan koro. Rickroll o hote pare, bondhu bujhe scan koro.', 'Password “12345678” chilo? QR o lojja paise.', 'Presentation er shesh slide e dao. Shobai phone ber korbe.'],

    spend: ['“Ektu khai” er mot khoroch dekhe boshe porba.', 'Rickshaw bhara 20 bolsilo. Namar por 40.', 'Offer chilo, tai lagbe na jinish ta o kinsi.', 'Taka gache dhore na. Dhorle gach ta o bhara ditam.', 'Cha 10 taka. Dine 7 bar. Math ta koro na.', 'Mash er shuru te raja, sheshe dim bhaji.'],
    split: ['Treat er kotha bole bill er shomoy phone ashlo.', '“Ami to shudhu coke khaisi.” Hishab tar o ase.', 'bKash number ta dao. Na, ekhon i dao.', 'Chuti niye wallet bashay rekhe asha ekta talent.', 'Bill ashle shobai menu pore. Abar.', 'Hishab porishkar, bondhutto o porishkar.'],
    age: ['Boyosh 20 par, tobu ma bole “choto manush”.', 'Class 5 er scholarship mone hoy kalke dilam.', 'Certificate er boyosh, ashol boyosh. Ami proshno kori na.', 'Birthday koto din baki? Treat er budget ready rakho.', 'Koto din beche aso dekho. Koto din porso, seta thak.', 'Boro hoye ki hoba? Boro to hoye gela.'],
    units: ['1 bigha koto? District bujhe uttor bodlay.', 'Amma er recipe te unit “andaz moto”. Oita convert hoy na.', 'Tapmatra 38 degree. Feels like: bhaja dim.', '“5 minute lagbe” mane 45 minute. Oita o convert hoy na.', 'Cup, glass, bati. Rannaghor er nijossho unit.', '1 KB te 1000 na 1024? Ei tarke bondhutto o bhange.']
  };
  /* What the pera meter says. On a full day it is always kind: the joke is never about the student failing. */
  const MOODS = {
    sleep: { id: 'mood-sleep', title: 'Meter ekhono ghumay', jokes: ['Class ar exam add koro. Tarpor amar ghum bhangbe.', 'Ami o 8 tar class e uthte pari na.'] },
    chill: { id: 'mood-chill', title: 'Pera nai. Enjoy.', jokes: ['Phone ta rekhe ekta ghum dao. Boi pore o thakbe.', 'Aj cha ta garam garam khete parba.', 'Eto shanti? Kichu bhule jao nai to?', 'Bondhu ke call dao. She o hoyto free.', 'Aj er weather: halka batash, pera nai.', 'Ei din gula screenshot kore rakho.', 'Chuti chuti gondho.', 'Ektu haste ber hou. Meter ami dekhtesi.'] },
    normal: { id: 'mood-normal', title: 'Normal pera.', jokes: ['Ajker ta aj shesh korle kal ghumate parba.', 'Pera ase, tobe cha o ase.', 'Ekta ekta kore dhoro. Shob eksathe na.', 'Bhat er age ekta kaj. Bhat er por arekta.', 'Majhamajhi. Biryani te lebu na thakar moto.', 'Hoye jabe. Shob shomoy hoy.', 'Meter 50. CGPA na, chinta koro na.', 'Aj ektu kaj, kal ektu kom pera.'] },
    full: { id: 'mood-full', title: 'Full pera. Breathe.', jokes: ['Age ek glass pani. Tarpor ekta page.', 'Shob aj shesh korte hobe na. Ekta diye shuru.', 'Exam er ager raat e shobai scientist. Tumi o parba.', 'Ei pera o chole jabe. Ager gula o gese.', 'Tumi ekla na. Pura class ekhon ei meter e.', '25 minute dao. Baki ta pore dekha jabe.', 'Ghum o syllabus er part. Skip koro na.', 'Deep breath. Meter kape, tumi na.'] }
  };

  /* Jokes come out like a shuffled pack: each one is seen before any repeats, and the same one never comes twice in a row.
     A place ('tile' or 'page') keeps its joke until newJokes(), so it doesn't change while someone is typing. */
  const packs = {}, showing = {}, latest = {};
  function joke(t, place) {
    const key = t.id + ' ' + place;
    if (!showing[key]) {
      if (!packs[t.id] || !packs[t.id].length) {
        packs[t.id] = Calc.shuffle(t.jokes);
        if (packs[t.id][0] === latest[t.id]) packs[t.id].push(packs[t.id].shift());
      }
      showing[key] = latest[t.id] = packs[t.id].shift();
    }
    return showing[key];
  }

  window.Catalog = {
    GROUPS, MOODS, joke,
    newJokes: () => { for (const k of Object.keys(showing)) delete showing[k]; },
    TOOLS: T.map(t => ({ id: t[0], group: t[1], name: t[2], about: t[3], jokes: [t[4], t[5]].concat(MORE[t[0]] || []), words: t[6], icon: t[7] })),
    get: id => window.Catalog.TOOLS.find(t => t.id === id)
  };
})();
