// Öğrenme yolu: okunuş üretici ve ders içeriği.
'use strict';

/* ---------- Okunuş üretici ----------
   Lehçe yazımdan Türkçe harflerle okunuş çıkarır: "Dziękuję" → "cen-KU-ye".
   Heceler tireyle ayrılır, vurgulu hece (sondan bir önceki) BÜYÜK yazılır; tek heceli kelimeler küçük kalır.
   Kurallarla çözülemeyen kelimeler için içerikte elle okunuş verilebilir. */
const PL_VOWELS = 'aeiouyąęó';
const TR_VOWELS = new Set(['a', 'e', 'ı', 'i', 'o', 'u']);
const VOICELESS = new Set(['p', 't', 'k', 'f', 's', 'ş', 'ç', 'ts', 'h']);
const DEVOICE = {b: 'p', d: 't', g: 'k', v: 'f', z: 's', j: 'ş', dz: 'ts', c: 'ç'};
function plWordUnits(w) {
  const s = w.toLocaleLowerCase('pl'), out = [];
  const isV = ch => ch && PL_VOWELS.includes(ch);
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i), next = k => s[i + k];
    const prev = out.length ? out[out.length - 1] : '';
    let m;
    // Yumuşatan "i": si/ci/zi/ni/dzi + sesli → tek ses; + ünsüz/son → ses + i
    if ((m = rest.match(/^(dzi|ci|si|zi|ni)/))) {
      const base = {dzi: 'c', ci: 'ç', si: 'ş', zi: 'j', ni: 'ny'}[m[1]];
      i += m[1].length;
      if (isV(s[i])) out.push(base); else out.push(base === 'ny' ? 'n' : base, 'i');
      continue;
    }
    if (rest.startsWith('szcz')) { out.push('ş', 'ç'); i += 4; continue; }
    if ((m = rest.match(/^(sz|cz|ch|rz|dż|dź|dz|au)/))) {
      const t = m[1];
      if (t === 'rz') out.push(['p', 't', 'k', 'h', 'f'].includes(prev) ? 'ş' : 'j');
      else if (t === 'au') out.push('a', 'w');
      else out.push({sz: 'ş', cz: 'ç', ch: 'h', dż: 'c', dź: 'c', dz: 'dz'}[t]);
      i += 2; continue;
    }
    const ch = s[i];
    if (ch === 'i' && i > 0 && !isV(s[i - 1]) && isV(next(1)) && !/[\s]/.test(s[i - 1])) { out.push('y'); i++; continue; }
    if (ch === 'ą' || ch === 'ę') {
      const v = ch === 'ą' ? 'o' : 'e', n = next(1) || '', end = !n || !/[a-ząćęłńóśźż]/.test(n);
      if (end) out.push(v);
      else if (/[bp]/.test(n)) out.push(v, 'm');
      else if (/[lł]/.test(n)) out.push(v);
      else out.push(v, 'n');
      i++; continue;
    }
    if (ch === 'ń' && next(1) && /[bcćdfghjklłmnprsśtwzźż]/.test(next(1))) { out.push('y', 'n'); i++; continue; }
    const map = {ć: 'ç', ś: 'ş', ź: 'j', ż: 'j', ń: 'ny', ł: 'w', w: 'v', c: 'ts', j: 'y', y: 'ı', ó: 'u', h: 'h', x: 'ks', q: 'k'};
    if (/[a-ząćęłńóśźż]/.test(ch)) out.push(map[ch] || ch);
    i++;
  }
  // Ötümsüzleşme: sert ünsüzden önce ve kelime sonunda b→p, d→t, g→k, w→f, z→s, ż→ş
  for (let k = out.length - 1; k >= 0; k--) {
    const u = out[k], nx = out[k + 1];
    if (DEVOICE[u] && (nx === undefined || VOICELESS.has(nx))) out[k] = DEVOICE[u];
  }
  // w sert ünsüzden sonra da f olur: twój → tfuy, kwiat → kfyat
  for (let k = 1; k < out.length; k++) if (out[k] === 'v' && VOICELESS.has(out[k - 1])) out[k] = 'f';
  return out;
}
const isTrV = u => TR_VOWELS.has(u);
// Hece başında birlikte kalabilen ünsüz grupları
const SONOR = new Set(['m', 'n', 'ny', 'r', 'l', 'w', 'y']);
// Ünsüz + y (yumuşamış ünsüz, ör. mi+a → mya) her zaman birlikte kalır
const tightPair = (a, b) => b === 'y' || (!SONOR.has(a) && ['r', 'l', 'w', 'v', 'f'].includes(b)) || (b === 'ş' && ['p', 't', 'k', 'h'].includes(a));
function goodOnset(c) {
  if (c.length < 2) return true;
  if (c.length === 2) return tightPair(c[0], c[1]) || (['s', 'ş', 'z', 'j'].includes(c[0]) && !SONOR.has(c[1]));
  return ['s', 'ş', 'z', 'j'].includes(c[0]) && !SONOR.has(c[1]) && goodOnset(c.slice(1));
}
function plSyllables(units) {
  const vIdx = units.map((u, i) => isTrV(u) ? i : -1).filter(i => i >= 0);
  if (vIdx.length <= 1) return [units.join('')];
  const syl = []; let start = 0;
  for (let k = 0; k < vIdx.length - 1; k++) {
    const a = vIdx[k], b = vIdx[k + 1], cl = units.slice(a + 1, b);
    let cut;
    if (cl.length === 0) cut = b;
    else if (cl.length === 1) cut = a + 1;
    else if (cl.length === 2) cut = tightPair(cl[0], cl[1]) ? a + 1 : a + 2;
    else { let k = 0; while (k < cl.length - 1 && !goodOnset(cl.slice(k))) k++; cut = a + 1 + k; }
    syl.push(units.slice(start, cut).join('')); start = cut;
  }
  syl.push(units.slice(start).join(''));
  return syl;
}
function plSay(text) {
  const words = text.split(/\s+/).map(tok => tok.replace(/[^\p{L}]/gu, '')).filter(Boolean);
  return words.map((word, i) => {
    const lw = word.toLocaleLowerCase('pl');
    if (lw === 'w' || lw === 'z') {
      const nx = words[i + 1] ? plWordUnits(words[i + 1])[0] : undefined;
      return lw === 'w' ? (VOICELESS.has(nx) ? 'f' : 'v') : (VOICELESS.has(nx) ? 's' : 'z');
    }
    const syl = plSyllables(plWordUnits(word));
    if (syl.length > 1) syl[syl.length - 2] = syl[syl.length - 2].toLocaleUpperCase('tr');
    return syl.join('-');
  }).filter(Boolean).join(' ');
}

/* ---------- Ders içeriği ----------
   Her ünitede dersler; her derste yeni kelimeler (w) ve cümleler (x).
   Kelime/cümle: [Lehçe, Türkçe, İngilizce, isteğe bağlı elle okunuş] */
const COURSE = [
  {id: 'u1', dlg: 'sasiad', c: 'red', pl: 'Pierwsze kroki', t: 'İlk adımlar', te: 'First steps', lessons: [
    {id: 'u1l1', t: 'Selamlaşma', te: 'Greetings', w: [
      ['cześć', 'selam', 'hi'],
      ['dzień dobry', 'günaydın, iyi günler', 'good morning, good day'],
      ['dobry wieczór', 'iyi akşamlar', 'good evening'],
      ['do widzenia', 'hoşça kalın', 'goodbye'],
      ['na razie', 'görüşürüz', 'see you'],
      ['dobranoc', 'iyi geceler', 'good night']
    ], x: [
      ['Cześć, na razie!', 'Selam, görüşürüz!', 'Hi, see you!'],
      ['Dobranoc i do widzenia!', 'İyi geceler ve hoşça kalın!', 'Good night and goodbye!']
    ]},
    {id: 'u1l2', t: 'Nezaket', te: 'Being polite', w: [
      ['proszę', 'lütfen, buyurun', 'please, here you are'],
      ['dziękuję', 'teşekkür ederim', 'thank you'],
      ['dzięki', 'sağ ol', 'thanks'],
      ['przepraszam', 'özür dilerim, affedersiniz', 'sorry, excuse me'],
      ['tak', 'evet', 'yes'],
      ['nie', 'hayır', 'no'],
      ['nie ma za co', 'bir şey değil', 'you’re welcome', 'nye ma ZA-tso']
    ], x: [
      ['Tak, proszę.', 'Evet, lütfen.', 'Yes, please.'],
      ['Nie, dziękuję.', 'Hayır, teşekkürler.', 'No, thank you.'],
      ['Dzięki, na razie!', 'Sağ ol, görüşürüz!', 'Thanks, see you!']
    ]},
    {id: 'u1l3', t: 'Nasılsın?', te: 'How are you?', w: [
      ['jak się masz?', 'nasılsın?', 'how are you?', 'yak şe maş'],
      ['dobrze', 'iyi', 'fine, well'],
      ['bardzo', 'çok', 'very'],
      ['a ty?', 'ya sen?', 'and you?'],
      ['też', 'de, da', 'also, too'],
      ['źle', 'kötü', 'badly']
    ], x: [
      ['Jak się masz?', 'Nasılsın?', 'How are you?', 'yak şe maş'],
      ['Bardzo dobrze, dziękuję.', 'Çok iyiyim, teşekkürler.', 'Very well, thank you.'],
      ['Dobrze, a ty?', 'İyiyim, ya sen?', 'Fine, and you?'],
      ['Też dobrze, dzięki.', 'Ben de iyiyim, sağ ol.', 'Fine too, thanks.']
    ]},
    {id: 'u1l4', t: 'Tanışma', te: 'Introductions', w: [
      ['mam na imię', 'benim adım', 'my name is', 'mam na İ-mye'],
      ['miło mi', 'memnun oldum', 'nice to meet you'],
      ['skąd jesteś?', 'nerelisin?', 'where are you from?'],
      ['jestem', '…-im (ben)', 'I am'],
      ['z Turcji', 'Türkiye’den', 'from Turkey', 's TUR-tsyi'],
      ['z Polski', 'Polonya’dan', 'from Poland', 's POL-ski']
    ], x: [
      ['Mam na imię Ola.', 'Benim adım Ola.', 'My name is Ola.', 'mam na İ-mye O-la'],
      ['Miło mi!', 'Memnun oldum!', 'Nice to meet you!'],
      ['Skąd jesteś?', 'Nerelisin?', 'Where are you from?'],
      ['Jestem z Turcji.', 'Türkiye’denim.', 'I’m from Turkey.', 'YES-tem s TUR-tsyi']
    ]}
  ]},
  {id: 'u2', dlg: 'tanisma', c: 'blue', pl: 'Ja i ty', t: 'Ben ve sen', te: 'Me and you', lessons: [
    {id: 'u2l1', t: 'Kişi zamirleri', te: 'Pronouns', w: [
      ['ja', 'ben', 'I'],
      ['ty', 'sen', 'you'],
      ['on', 'o (erkek)', 'he'],
      ['ona', 'o (kadın)', 'she'],
      ['my', 'biz', 'we'],
      ['oni', 'onlar', 'they']
    ], x: [
      ['Ja i ty.', 'Ben ve sen.', 'You and me.'],
      ['On i ona.', 'O (erkek) ve o (kadın).', 'He and she.'],
      ['My i oni.', 'Biz ve onlar.', 'Us and them.']
    ]},
    {id: 'u2l2', t: 'być: olmak', te: 'być: to be', w: [
      ['jesteś', '…-sin (sen)', 'you are'],
      ['jest', '…-dir (o)', 'he / she is'],
      ['jesteśmy', '…-iz (biz)', 'we are'],
      ['jesteście', '…-siniz (siz)', 'you (pl.) are'],
      ['są', '…-dirler (onlar)', 'they are'],
      ['tutaj', 'burada', 'here']
    ], x: [
      ['Ty jesteś z Polski.', 'Sen Polonya’dansın.', 'You are from Poland.'],
      ['On jest tutaj.', 'O burada.', 'He is here.'],
      ['Jesteśmy z Turcji.', 'Türkiye’deniz.', 'We are from Turkey.', 'yes-TEŞ-mı s TUR-tsyi'],
      ['Oni są tutaj.', 'Onlar burada.', 'They are here.']
    ]},
    {id: 'u2l3', t: 'Milliyetler', te: 'Nationalities', w: [
      ['Turek', 'Türk (erkek)', 'Turkish man'],
      ['Turczynka', 'Türk (kadın)', 'Turkish woman'],
      ['Polak', 'Polonyalı (erkek)', 'Polish man'],
      ['Polka', 'Polonyalı (kadın)', 'Polish woman'],
      ['mówię', 'konuşuyorum', 'I speak'],
      ['po polsku', 'Lehçe', 'in Polish'],
      ['po turecku', 'Türkçe', 'in Turkish']
    ], x: [
      ['Jestem Turkiem.', 'Türk’üm (erkek).', 'I’m Turkish (man).'],
      ['Jestem Turczynką.', 'Türk’üm (kadın).', 'I’m Turkish (woman).'],
      ['Ola jest Polką.', 'Ola Polonyalı.', 'Ola is Polish.'],
      ['Mówię po turecku.', 'Türkçe konuşuyorum.', 'I speak Turkish.']
    ]},
    {id: 'u2l4', t: 'Sorular', te: 'Questions', w: [
      ['kto?', 'kim?', 'who?'],
      ['co?', 'ne?', 'what?'],
      ['gdzie?', 'nerede?', 'where?'],
      ['czy', 'mı, mi (soru)', 'question word (do…?)'],
      ['to', 'bu', 'this, that'],
      ['jak?', 'nasıl?', 'how?']
    ], x: [
      ['Kto to jest?', 'Bu kim?', 'Who is that?'],
      ['Co to jest?', 'Bu ne?', 'What is this?'],
      ['Gdzie jest Ola?', 'Ola nerede?', 'Where is Ola?'],
      ['Czy jesteś z Polski?', 'Polonya’dan mısın?', 'Are you from Poland?', 'çı YES-teş s POL-ski']
    ]}
  ]},
  {id: 'u3', dlg: 'kafe', c: 'green', pl: 'W kawiarni', t: 'Kafede', te: 'At the café', lessons: [
    {id: 'u3l1', t: 'İçecekler', te: 'Drinks', w: [
      ['kawa', 'kahve', 'coffee'],
      ['herbata', 'çay', 'tea'],
      ['woda', 'su', 'water'],
      ['sok', 'meyve suyu', 'juice'],
      ['mleko', 'süt', 'milk'],
      ['piwo', 'bira', 'beer']
    ], x: [
      ['Kawa i woda.', 'Kahve ve su.', 'Coffee and water.'],
      ['Herbata z mlekiem.', 'Sütlü çay.', 'Tea with milk.', 'her-BA-ta z mle-KYEM'],
      ['Sok i piwo.', 'Meyve suyu ve bira.', 'Juice and beer.']
    ]},
    {id: 'u3l2', t: 'Sipariş', te: 'Ordering', w: [
      ['poproszę', '… alayım, lütfen', 'I’d like…, please'],
      ['kawę', 'kahve (sipariş ederken)', 'coffee (when ordering)'],
      ['herbatę', 'çay (sipariş ederken)', 'tea (when ordering)'],
      ['wodę', 'su (sipariş ederken)', 'water (when ordering)'],
      ['dla mnie', 'benim için, bana', 'for me'],
      ['to samo', 'aynısı', 'the same']
    ], x: [
      ['Poproszę kawę.', 'Bir kahve alayım.', 'A coffee, please.'],
      ['Poproszę herbatę.', 'Bir çay alayım.', 'A tea, please.'],
      ['Dla mnie to samo.', 'Bana da aynısı.', 'The same for me.'],
      ['Poproszę wodę, dziękuję.', 'Su alayım, teşekkürler.', 'Water, please, thank you.']
    ]},
    {id: 'u3l3', t: 'Yiyecekler', te: 'Food', w: [
      ['chleb', 'ekmek', 'bread'],
      ['ser', 'peynir', 'cheese'],
      ['ciasto', 'pasta, kek', 'cake'],
      ['kanapka', 'sandviç', 'sandwich'],
      ['zupa', 'çorba', 'soup'],
      ['pierogi', 'pierogi (mantı)', 'pierogi (dumplings)']
    ], x: [
      ['Chleb i ser.', 'Ekmek ve peynir.', 'Bread and cheese.'],
      ['Poproszę zupę.', 'Bir çorba alayım.', 'A soup, please.'],
      ['Pierogi są dobre.', 'Pierogi güzel.', 'Pierogi are good.'],
      ['Kawa i ciasto, proszę.', 'Kahve ve kek, lütfen.', 'Coffee and cake, please.']
    ]},
    {id: 'u3l4', t: 'Hesap', te: 'The bill', w: [
      ['rachunek', 'hesap', 'the bill'],
      ['ile kosztuje?', 'ne kadar?', 'how much is it?'],
      ['złoty', 'zloti (para birimi)', 'złoty (currency)'],
      ['mogę', '-ebilir miyim, -ebilirim', 'can I, I can'],
      ['kartą', 'kartla', 'by card'],
      ['gotówką', 'nakit', 'in cash']
    ], x: [
      ['Ile to kosztuje?', 'Bu ne kadar?', 'How much is it?'],
      ['Poproszę rachunek.', 'Hesabı alabilir miyim?', 'The bill, please.'],
      ['Mogę zapłacić kartą?', 'Kartla ödeyebilir miyim?', 'Can I pay by card?'],
      ['Gotówką, proszę.', 'Nakit, lütfen.', 'Cash, please.']
    ]}
  ]},
  {id: 'u4', dlg: 'arkadas', c: 'gold', pl: 'Liczby i czas', t: 'Sayılar ve zaman', te: 'Numbers and time', lessons: [
    {id: 'u4l1', t: '1–5', te: '1–5', w: [
      ['zero', 'sıfır', 'zero'],
      ['jeden', 'bir', 'one'],
      ['dwa', 'iki', 'two'],
      ['trzy', 'üç', 'three'],
      ['cztery', 'dört', 'four'],
      ['pięć', 'beş', 'five']
    ], x: [
      ['Jeden, dwa, trzy.', 'Bir, iki, üç.', 'One, two, three.'],
      ['Cztery i pięć.', 'Dört ve beş.', 'Four and five.'],
      ['Dwa piwa, proszę.', 'İki bira, lütfen.', 'Two beers, please.']
    ]},
    {id: 'u4l2', t: '6–10', te: '6–10', w: [
      ['sześć', 'altı', 'six'],
      ['siedem', 'yedi', 'seven'],
      ['osiem', 'sekiz', 'eight'],
      ['dziewięć', 'dokuz', 'nine'],
      ['dziesięć', 'on', 'ten'],
      ['sto', 'yüz', 'a hundred']
    ], x: [
      ['Sześć, siedem, osiem.', 'Altı, yedi, sekiz.', 'Six, seven, eight.'],
      ['Dziewięć i dziesięć.', 'Dokuz ve on.', 'Nine and ten.'],
      ['To kosztuje dziesięć złotych.', 'Bu on zloti.', 'It costs ten złoty.']
    ]},
    {id: 'u4l3', t: 'Ne zaman?', te: 'When?', w: [
      ['która godzina?', 'saat kaç?', 'what time is it?'],
      ['teraz', 'şimdi', 'now'],
      ['dzisiaj', 'bugün', 'today'],
      ['jutro', 'yarın', 'tomorrow'],
      ['rano', 'sabah', 'in the morning'],
      ['wieczorem', 'akşam, akşamleyin', 'in the evening']
    ], x: [
      ['Która jest godzina?', 'Saat kaç?', 'What time is it?'],
      ['Dzisiaj wieczorem.', 'Bu akşam.', 'This evening.'],
      ['Jutro rano.', 'Yarın sabah.', 'Tomorrow morning.'],
      ['Do jutra!', 'Yarın görüşürüz!', 'See you tomorrow!']
    ]},
    {id: 'u4l4', t: 'Haftanın günleri', te: 'Days of the week', w: [
      ['poniedziałek', 'pazartesi', 'Monday'],
      ['wtorek', 'salı', 'Tuesday'],
      ['środa', 'çarşamba', 'Wednesday'],
      ['czwartek', 'perşembe', 'Thursday'],
      ['piątek', 'cuma', 'Friday'],
      ['sobota', 'cumartesi', 'Saturday'],
      ['niedziela', 'pazar', 'Sunday']
    ], x: [
      ['Dzisiaj jest piątek.', 'Bugün cuma.', 'Today is Friday.'],
      ['Jutro jest sobota.', 'Yarın cumartesi.', 'Tomorrow is Saturday.'],
      ['W niedzielę jestem w domu.', 'Pazar günü evdeyim.', 'On Sunday I’m at home.']
    ]}
  ]},
  {id: 'u5', dlg: 'rodzina', c: 'red', pl: 'Rodzina', t: 'Aile', te: 'Family', lessons: [
    {id: 'u5l1', t: 'Aile üyeleri', te: 'Family members', w: [
      ['mama', 'anne', 'mum'],
      ['tata', 'baba', 'dad'],
      ['brat', 'erkek kardeş', 'brother'],
      ['siostra', 'kız kardeş', 'sister'],
      ['syn', 'oğul', 'son'],
      ['córka', 'kız evlat', 'daughter']
    ], x: [
      ['Mama i tata.', 'Annem ve babam.', 'Mum and dad.'],
      ['To jest mój brat.', 'Bu benim erkek kardeşim.', 'This is my brother.'],
      ['Moja siostra jest tutaj.', 'Kız kardeşim burada.', 'My sister is here.']
    ]},
    {id: 'u5l2', t: 'Benim ailem', te: 'My family', w: [
      ['rodzina', 'aile', 'family'],
      ['mój', 'benim (erkek kelimeyle)', 'my (with masculine nouns)'],
      ['moja', 'benim (kadın kelimeyle)', 'my (with feminine nouns)'],
      ['twój', 'senin', 'your'],
      ['żona', 'eş (kadın)', 'wife'],
      ['mąż', 'eş (erkek), koca', 'husband']
    ], x: [
      ['To jest moja rodzina.', 'Bu benim ailem.', 'This is my family.'],
      ['Moja żona jest z Polski.', 'Eşim Polonya’dan.', 'My wife is from Poland.'],
      ['Mój mąż jest Turkiem.', 'Kocam Türk.', 'My husband is Turkish.'],
      ['Twój brat jest tutaj?', 'Erkek kardeşin burada mı?', 'Is your brother here?']
    ]},
    {id: 'u5l3', t: 'Var, yok', te: 'Have, don’t have', w: [
      ['mam', '… var (bende)', 'I have'],
      ['masz', '… var (sende)', 'you have'],
      ['ma', '… var (onda)', 'he / she has'],
      ['nie mam', '… yok (bende)', 'I don’t have'],
      ['dziecko', 'çocuk', 'child'],
      ['dzieci', 'çocuklar', 'children']
    ], x: [
      ['Mam brata.', 'Bir erkek kardeşim var.', 'I have a brother.'],
      ['Masz dzieci?', 'Çocuğun var mı?', 'Do you have children?'],
      ['Nie mam siostry.', 'Kız kardeşim yok.', 'I don’t have a sister.'],
      ['Ola ma dziecko.', 'Ola’nın bir çocuğu var.', 'Ola has a child.']
    ]},
    {id: 'u5l4', t: 'Yaş', te: 'Age', w: [
      ['ile masz lat?', 'kaç yaşındasın?', 'how old are you?'],
      ['lat', 'yaş, yıl (sayıdan sonra)', 'years (after numbers)'],
      ['dwadzieścia', 'yirmi', 'twenty'],
      ['trzydzieści', 'otuz', 'thirty'],
      ['czterdzieści', 'kırk', 'forty'],
      ['pięćdziesiąt', 'elli', 'fifty']
    ], x: [
      ['Ile masz lat?', 'Kaç yaşındasın?', 'How old are you?'],
      ['Mam dwadzieścia lat.', 'Yirmi yaşındayım.', 'I’m twenty.'],
      ['Ona ma trzydzieści lat.', 'O otuz yaşında.', 'She’s thirty.'],
      ['Mój tata ma pięćdziesiąt lat.', 'Babam elli yaşında.', 'My dad is fifty.']
    ]}
  ]},
  {id: 'u6', dlg: 'dom', c: 'blue', pl: 'Dom', t: 'Ev', te: 'Home', lessons: [
    {id: 'u6l1', t: 'Odalar', te: 'Rooms', w: [
      ['dom', 'ev', 'house, home'],
      ['mieszkanie', 'daire', 'flat'],
      ['pokój', 'oda', 'room'],
      ['kuchnia', 'mutfak', 'kitchen'],
      ['łazienka', 'banyo', 'bathroom'],
      ['okno', 'pencere', 'window']
    ], x: [
      ['To jest mój dom.', 'Bu benim evim.', 'This is my house.'],
      ['Gdzie jest łazienka?', 'Banyo nerede?', 'Where is the bathroom?'],
      ['Mam małe mieszkanie.', 'Küçük bir dairem var.', 'I have a small flat.']
    ]},
    {id: 'u6l2', t: 'Eşyalar', te: 'Things at home', w: [
      ['stół', 'masa', 'table'],
      ['krzesło', 'sandalye', 'chair'],
      ['łóżko', 'yatak', 'bed'],
      ['drzwi', 'kapı', 'door', 'cvi'],
      ['lodówka', 'buzdolabı', 'fridge'],
      ['klucz', 'anahtar', 'key']
    ], x: [
      ['Stół i krzesło.', 'Masa ve sandalye.', 'A table and a chair.'],
      ['Gdzie jest klucz?', 'Anahtar nerede?', 'Where is the key?'],
      ['Łóżko jest w pokoju.', 'Yatak odada.', 'The bed is in the room.']
    ]},
    {id: 'u6l3', t: 'Nasıl?', te: 'Describing', w: [
      ['duży', 'büyük', 'big'],
      ['mały', 'küçük', 'small'],
      ['nowy', 'yeni', 'new'],
      ['stary', 'eski, yaşlı', 'old'],
      ['ładny', 'güzel', 'nice, pretty'],
      ['ale', 'ama', 'but']
    ], x: [
      ['Dom jest duży.', 'Ev büyük.', 'The house is big.'],
      ['Pokój jest mały, ale ładny.', 'Oda küçük ama güzel.', 'The room is small but nice.'],
      ['Mam nowy telefon.', 'Yeni bir telefonum var.', 'I have a new phone.']
    ]},
    {id: 'u6l4', t: 'Nerede?', te: 'Where is it?', w: [
      ['w domu', 'evde', 'at home'],
      ['tam', 'orada', 'there'],
      ['na stole', 'masanın üstünde', 'on the table'],
      ['w kuchni', 'mutfakta', 'in the kitchen'],
      ['obok', 'yanında', 'next to'],
      ['kot', 'kedi', 'cat']
    ], x: [
      ['Jestem w domu.', 'Evdeyim.', 'I’m at home.'],
      ['Klucz jest na stole.', 'Anahtar masanın üstünde.', 'The key is on the table.'],
      ['Mama jest w kuchni.', 'Annem mutfakta.', 'Mum is in the kitchen.'],
      ['Kot jest tam.', 'Kedi orada.', 'The cat is over there.']
    ]}
  ]},
  {id: 'u7', dlg: 'market', c: 'green', pl: 'Zakupy', t: 'Alışveriş', te: 'Shopping', lessons: [
    {id: 'u7l1', t: 'Markette', te: 'At the shop', w: [
      ['sklep', 'dükkân, market', 'shop'],
      ['jabłko', 'elma', 'apple', 'YAP-ko'],
      ['pomidor', 'domates', 'tomato'],
      ['ziemniaki', 'patates', 'potatoes'],
      ['jajka', 'yumurtalar', 'eggs'],
      ['masło', 'tereyağı', 'butter']
    ], x: [
      ['Poproszę chleb i masło.', 'Ekmek ve tereyağı alayım.', 'Bread and butter, please.'],
      ['Gdzie są jajka?', 'Yumurtalar nerede?', 'Where are the eggs?'],
      ['Jabłko i pomidor.', 'Bir elma ve bir domates.', 'An apple and a tomato.', 'YAP-ko i po-Mİ-dor']
    ]},
    {id: 'u7l2', t: 'Fiyatlar', te: 'Prices', w: [
      ['kilogram', 'kilo', 'kilogram'],
      ['pół kilo', 'yarım kilo', 'half a kilo'],
      ['tanio', 'ucuz', 'cheap'],
      ['za drogo', 'çok pahalı', 'too expensive'],
      ['trochę', 'biraz', 'a little'],
      ['reszta', 'para üstü', 'change (money)']
    ], x: [
      ['Pół kilo pomidorów, proszę.', 'Yarım kilo domates, lütfen.', 'Half a kilo of tomatoes, please.'],
      ['Trochę za drogo.', 'Biraz pahalı.', 'A bit too expensive.'],
      ['Tu jest tanio.', 'Burası ucuz.', 'It’s cheap here.']
    ]},
    {id: 'u7l3', t: 'Giysiler', te: 'Clothes', w: [
      ['koszula', 'gömlek', 'shirt'],
      ['spodnie', 'pantolon', 'trousers'],
      ['buty', 'ayakkabı', 'shoes'],
      ['kurtka', 'mont', 'jacket'],
      ['sukienka', 'elbise', 'dress'],
      ['rozmiar', 'beden', 'size']
    ], x: [
      ['Szukam kurtki.', 'Bir mont arıyorum.', 'I’m looking for a jacket.'],
      ['Jaki rozmiar?', 'Hangi beden?', 'What size?'],
      ['Te buty są ładne.', 'Bu ayakkabılar güzel.', 'These shoes are nice.']
    ]},
    {id: 'u7l4', t: 'Kasada', te: 'At the till', w: [
      ['kasa', 'kasa', 'till'],
      ['płacę', 'ödüyorum', 'I’m paying'],
      ['torebka', 'poşet', 'bag'],
      ['paragon', 'fiş', 'receipt'],
      ['kolejka', 'sıra, kuyruk', 'queue'],
      ['promocja', 'indirim, kampanya', 'sale, special offer']
    ], x: [
      ['Gdzie jest kasa?', 'Kasa nerede?', 'Where is the till?'],
      ['Płacę kartą.', 'Kartla ödüyorum.', 'I’m paying by card.'],
      ['Czy to jest w promocji?', 'Bu indirimde mi?', 'Is this on sale?', 'çı to yest f pro-MO-tsyi']
    ]}
  ]},
  {id: 'u8', dlg: 'ulasim', c: 'gold', pl: 'W mieście', t: 'Şehirde', te: 'In the city', lessons: [
    {id: 'u8l1', t: 'Yerler', te: 'Places', w: [
      ['dworzec', 'gar', 'station'],
      ['lotnisko', 'havalimanı', 'airport'],
      ['przystanek', 'durak', 'stop (bus, tram)'],
      ['apteka', 'eczane', 'pharmacy'],
      ['bank', 'banka', 'bank'],
      ['hotel', 'otel', 'hotel']
    ], x: [
      ['Gdzie jest apteka?', 'Eczane nerede?', 'Where is the pharmacy?'],
      ['Dworzec jest tam.', 'Gar orada.', 'The station is over there.'],
      ['Hotel jest obok banku.', 'Otel bankanın yanında.', 'The hotel is next to the bank.']
    ]},
    {id: 'u8l2', t: 'Yön tarifi', te: 'Directions', w: [
      ['prosto', 'düz', 'straight on'],
      ['w lewo', 'sola', 'left'],
      ['w prawo', 'sağa', 'right'],
      ['potem', 'sonra', 'then'],
      ['blisko', 'yakın', 'near'],
      ['daleko', 'uzak', 'far']
    ], x: [
      ['Proszę iść prosto.', 'Düz gidin.', 'Go straight on.'],
      ['Potem w lewo.', 'Sonra sola.', 'Then left.'],
      ['To jest daleko?', 'Uzak mı?', 'Is it far?'],
      ['Nie, to jest blisko.', 'Hayır, yakın.', 'No, it’s close.']
    ]},
    {id: 'u8l3', t: 'Ulaşım', te: 'Getting around', w: [
      ['autobus', 'otobüs', 'bus'],
      ['tramwaj', 'tramvay', 'tram'],
      ['pociąg', 'tren', 'train'],
      ['taksówka', 'taksi', 'taxi'],
      ['bilet', 'bilet', 'ticket'],
      ['jadę', 'gidiyorum (araçla)', 'I’m going (by vehicle)']
    ], x: [
      ['Jadę autobusem.', 'Otobüsle gidiyorum.', 'I’m going by bus.'],
      ['Gdzie kupię bilet?', 'Bileti nereden alırım?', 'Where can I buy a ticket?'],
      ['Pociąg do Krakowa.', 'Krakov treni.', 'The train to Kraków.']
    ]},
    {id: 'u8l4', t: 'Şehirde gezmek', te: 'Exploring the city', w: [
      ['centrum', 'şehir merkezi', 'city centre'],
      ['ulica', 'sokak', 'street'],
      ['plac', 'meydan', 'square'],
      ['most', 'köprü', 'bridge'],
      ['mapa', 'harita', 'map'],
      ['jak dojść do…?', '…’e nasıl gidilir?', 'how do I get to…?', 'yak doyşç do']
    ], x: [
      ['Jak dojść do centrum?', 'Merkeze nasıl gidilir?', 'How do I get to the centre?', 'yak doyşç do TSEN-trum'],
      ['Przepraszam, gdzie jest ulica Długa?', 'Affedersiniz, Długa Sokağı nerede?', 'Excuse me, where is Długa Street?'],
      ['Most jest blisko.', 'Köprü yakında.', 'The bridge is nearby.']
    ]}
  ]},
  {id: 'u9', dlg: 'wigilia', c: 'red', pl: 'Kultura', t: 'Kültür', te: 'Culture', lessons: [
    {id: 'u9l1', t: 'Polonya mutfağı', te: 'Polish food', w: [
      ['pierogi', 'pierogi (Polonya mantısı)', 'pierogi (dumplings)'],
      ['żurek', 'ekşi çavdar çorbası', 'sour rye soup'],
      ['bigos', 'lahanalı avcı yahnisi', 'hunter’s stew'],
      ['barszcz', 'pancar çorbası', 'beetroot soup'],
      ['oscypek', 'tütsülenmiş koyun peyniri', 'smoked sheep’s cheese'],
      ['pączek', 'reçelli pişi', 'doughnut']
    ], x: [
      ['Lubię pierogi.', 'Pierogi severim.', 'I like pierogi.'],
      ['Poproszę żurek i bigos.', 'Żurek ve bigos alayım.', 'Żurek and bigos, please.'],
      ['Oscypek jest z gór.', 'Oscypek dağlardan gelir.', 'Oscypek comes from the mountains.']
    ]},
    {id: 'u9l2', t: 'Hayvanlar ve doğa', te: 'Animals and nature', w: [
      ['żubr', 'Avrupa bizonu', 'European bison'],
      ['bocian', 'leylek', 'stork'],
      ['koń', 'at', 'horse'],
      ['orzeł', 'kartal', 'eagle'],
      ['las', 'orman', 'forest'],
      ['góry', 'dağlar', 'mountains']
    ], x: [
      ['Żubr mieszka w lesie.', 'Bizon ormanda yaşar.', 'The bison lives in the forest.'],
      ['Bocian jest na dachu.', 'Leylek çatıda.', 'The stork is on the roof.'],
      ['Lubię góry.', 'Dağları severim.', 'I like the mountains.']
    ]},
    {id: 'u9l3', t: 'Simgeler', te: 'Symbols', w: [
      ['flaga', 'bayrak', 'flag'],
      ['biały', 'beyaz', 'white'],
      ['czerwony', 'kırmızı', 'red'],
      ['smok', 'ejderha', 'dragon'],
      ['syrenka', 'deniz kızı', 'mermaid'],
      ['zamek', 'kale, şato', 'castle']
    ], x: [
      ['Flaga jest biała i czerwona.', 'Bayrak beyaz ve kırmızı.', 'The flag is white and red.'],
      ['Smok mieszka pod zamkiem.', 'Ejderha kalenin altında yaşar.', 'The dragon lives under the castle.'],
      ['Syrenka jest z Warszawy.', 'Deniz kızı Varşova’dan.', 'The mermaid is from Warsaw.']
    ]},
    {id: 'u9l4', t: 'Bayramlar', te: 'Holidays', w: [
      ['Wigilia', 'Noel arifesi', 'Christmas Eve'],
      ['święta', 'bayram, tatil günleri', 'holidays'],
      ['opłatek', 'Noel gofreti', 'Christmas wafer'],
      ['wesołych świąt!', 'mutlu bayramlar!', 'merry Christmas!'],
      ['sto lat!', 'nice yıllara! (yüz yıl)', 'happy birthday! (a hundred years)'],
      ['tradycja', 'gelenek', 'tradition']
    ], x: [
      ['Wesołych Świąt!', 'Mutlu Noeller!', 'Merry Christmas!'],
      ['To jest polska tradycja.', 'Bu bir Polonya geleneği.', 'This is a Polish tradition.'],
      ['Sto lat, sto lat!', 'Nice yıllara, nice yıllara!', 'A hundred years, a hundred years!']
    ]}
  ]}
];

// Günün Polonya'sı: k = tür, say = okunuş, st / se = kısa hikâye (Türkçe / İngilizce)
const CULTURE = [
  {k: 'yemek', pl: 'oscypek', say: 'os-TSI-pek', tr: 'tütsülenmiş koyun peyniri', en: 'smoked sheep’s cheese',
    st: 'Tatra dağlarının eteğindeki Podhale’de yapılır, üstü oyma kalıplarla desenlenir. AB koruması altındadır; başka yerde bu adla üretilemez. Zakopane’de ızgarada, yaban mersini reçeliyle yenir.',
    se: 'Made in Podhale at the foot of the Tatra mountains and pressed in carved wooden moulds. It has EU protection, so nothing made elsewhere can use the name. In Zakopane it’s grilled and served with cranberry jam.'},
  {k: 'yemek', pl: 'obwarzanek krakowski', say: 'ob-va-JA-nek kra-KOF-ski', tr: 'Krakov simidi', en: 'Kraków bread ring',
    st: 'Simide benzeyen, susamlı ya da haşhaşlı halka ekmek. Krakov’da her köşedeki mavi arabalarda satılır ve AB korumalıdır. Hamuru fırından önce haşlandığı için hafif çiğnektir.',
    se: 'A bread ring a bit like a simit, topped with sesame or poppy seeds. It’s sold from little blue carts on every corner in Kraków and has EU protection. The dough is boiled before baking, which gives it its chew.'},
  {k: 'yemek', pl: 'rogal świętomarciński', say: 'RO-gal şfyen-to-mar-ÇİN-ski', tr: 'Poznań ay çöreği', en: 'St Martin’s croissant',
    st: 'Beyaz haşhaş ve badem dolgulu, Poznań’a özgü ay çöreği. Her yıl 11 Kasım’da, hem Bağımsızlık Günü hem Aziz Martin Günü’nde, şehirde yüz binlercesi yenir.',
    se: 'A crescent pastry filled with white poppy seeds and almonds, unique to Poznań. Every 11 November, both Independence Day and St Martin’s Day, the city eats hundreds of thousands of them.'},
  {k: 'yemek', pl: 'żurek', say: 'JU-rek', tr: 'ekşi çavdar çorbası', en: 'sour rye soup',
    st: 'Ekşimiş çavdar unu mayasıyla yapılan, içinde beyaz sucuk ve haşlanmış yumurta olan çorba. Çoğu zaman oyulmuş bir somun ekmeğin içinde gelir. Paskalya sofrasının vazgeçilmezidir.',
    se: 'A soup made with fermented rye flour, with white sausage and a boiled egg inside. It often comes served in a hollowed-out loaf of bread. No Easter table is complete without it.'},
  {k: 'yemek', pl: 'ptasie mleczko', say: 'PTA-şe MLEÇ-ko', tr: '“kuş sütü” şekerlemesi', en: '“bird’s milk” sweets',
    st: 'Çikolata kaplı, köpük gibi yumuşak şekerleme. 1936’da Varşovalı Wedel firması yaptı. Adı, “her şeyin var, bir kuş sütü eksik” deyimindeki gibi “bulunmaz lezzet” demek.',
    se: 'Soft, mousse-like sweets coated in chocolate, created by the Warsaw company Wedel in 1936. The name means a treat so rare it’s like “bird’s milk”, something you can’t get.'},
  {k: 'gelenek', pl: 'Tłusty Czwartek', say: 'TWUS-tı ÇFAR-tek', tr: '“Yağlı Perşembe”', en: '“Fat Thursday”',
    st: 'Paskalya orucundan önceki son perşembe. Bütün ülke gül reçelli pączki yer; pastanelerin önünde sabahtan kuyruk olur. O gün hiç pączek yemeyenin yılı şanssız geçer derler.',
    se: 'The last Thursday before Lent. The whole country eats rose-jam pączki, and bakeries have queues from early morning. They say whoever doesn’t eat a single pączek that day will have an unlucky year.'},
  {k: 'hayvan', pl: 'żubr', say: 'jubr', tr: 'Avrupa bizonu', en: 'European bison',
    st: 'Avrupa’nın en büyük kara hayvanı. 1920’lerde vahşi doğada soyu tükendi; hayvanat bahçelerinde kalan birkaç bizondan yeniden çoğaltıldı. Bugün Białowieża Ormanı’nda özgürce yaşıyorlar.',
    se: 'Europe’s largest land animal. It died out in the wild in the 1920s and was bred back from a handful of zoo animals. Today they roam free again in the Białowieża Forest.'},
  {k: 'hayvan', pl: 'bocian', say: 'BO-çan', tr: 'beyaz leylek', en: 'white stork',
    st: 'Dünyadaki beyaz leyleklerin yaklaşık dörtte biri Polonya’da yuva yapar. “Her dört leylekten biri Polonyalıdır” diye bir söz vardır. Köylerde çatıya yuva yapan leylek eve şans getirir.',
    se: 'About a quarter of the world’s white storks nest in Poland, hence the saying “one stork in four is Polish”. In villages, a stork nesting on your roof is said to bring luck.'},
  {k: 'hayvan', pl: 'konik polski', say: 'KO-nik POL-ski', tr: 'Polonya atı', en: 'Polish konik',
    st: 'Küçük, boz renkli, dayanıklı bir at ırkı. Soyu tükenmiş yabani at tarpanın torunu sayılır. Bugün Avrupa’nın birçok doğa koruma alanında otlakları korumak için kullanılır.',
    se: 'A small, mouse-grey, hardy horse breed, thought to descend from the extinct wild tarpan. Today it’s used in nature reserves across Europe to keep grasslands healthy.'},
  {k: 'simge', pl: 'biały orzeł', say: 'BYA-wı O-jew', tr: 'beyaz kartal', en: 'white eagle',
    st: 'Kırmızı zemin üstündeki taçlı beyaz kartal, Polonya’nın devlet armasıdır. Efsaneye göre kurucu Lech yuvasındaki beyaz kartalı görüp oraya Gniezno’yu kurdu; gniazdo “yuva” demektir.',
    se: 'A crowned white eagle on red is Poland’s coat of arms. Legend says the founder Lech saw a white eagle in its nest and built Gniezno there; gniazdo means “nest”.'},
  {k: 'simge', pl: 'Syrenka', say: 'sı-REN-ka', tr: 'Varşova deniz kızı', en: 'the Warsaw mermaid',
    st: 'Elinde kılıç ve kalkan tutan deniz kızı, Varşova’nın armasıdır. Efsaneye göre Vistül nehrinde yaşar ve şehri korur. Eski Şehir meydanında bir heykeli vardır.',
    se: 'A mermaid holding a sword and shield is Warsaw’s coat of arms. Legend says she lives in the Vistula and protects the city. There’s a statue of her in the Old Town square.'},
  {k: 'simge', pl: 'Smok Wawelski', say: 'smok va-VEL-ski', tr: 'Wawel ejderhası', en: 'the Wawel Dragon',
    st: 'Krakov’daki Wawel tepesinin altındaki mağarada yaşayan ejderha. Bir ayakkabıcı çırağı, içine kükürt doldurduğu bir koyunla onu yendi. Bugün mağaranın önündeki heykeli gerçekten ateş püskürtür.',
    se: 'The dragon that lived in a cave under Wawel Hill in Kraków. A shoemaker’s apprentice beat it with a sheep stuffed with sulphur. Its statue by the cave really does breathe fire.'},
  {k: 'simge', pl: 'wycinanki', say: 'vı-çi-NAN-ki', tr: 'kâğıt oymaları', en: 'paper cut-outs',
    st: 'Renkli kâğıtlardan makasla kesilen halk sanatı. Łowicz stilinde kat kat renkli çiçekler, horozlar ve rozetler yapılır. Bu uygulamadaki rozet ve motifler de bu sanattan esinlendi.',
    se: 'A folk art of cutting coloured paper with scissors. In the Łowicz style, flowers, roosters and rosettes are layered in many colours. The rosette and motifs in this app are inspired by it.'},
  {k: 'simge', pl: 'bursztyn', say: 'BUR-ştın', tr: 'kehribar', en: 'amber',
    st: 'Milyonlarca yıllık fosilleşmiş ağaç reçinesi; fırtınadan sonra Baltık kıyısına vurur. Gdańsk “dünyanın kehribar başkenti” sayılır. Bazı parçaların içinde donup kalmış böcekler bulunur.',
    se: 'Fossilised tree resin millions of years old that washes up on the Baltic coast after storms. Gdańsk calls itself the world capital of amber. Some pieces have insects frozen inside.'},
  {k: 'gelenek', pl: 'Wigilia', say: 'vi-Gİ-lya', tr: 'Noel arifesi yemeği', en: 'Christmas Eve supper',
    st: 'Gökyüzünde ilk yıldız görününce sofraya oturulur ve 12 çeşit etsiz yemek yenir. Önce opłatek denen ince gofret paylaşılır. Masada beklenmedik bir misafir için hep boş bir tabak bırakılır.',
    se: 'The meal starts when the first star appears in the sky, with twelve meat-free dishes. First everyone shares a thin wafer called opłatek. An extra plate is always left for an unexpected guest.'},
  {k: 'gelenek', pl: 'śmigus-dyngus', say: 'ŞMİ-gus DIN-gus', tr: 'Islak Pazartesi', en: 'Wet Monday',
    st: 'Paskalya pazartesisi herkes birbirini suyla ıslatır: kovalarla, su tabancalarıyla, balkonlardan. Sokakta kuru kalmak neredeyse imkânsızdır. Eskiden ıslanan kızın o yıl evleneceğine inanılırdı.',
    se: 'On Easter Monday everyone soaks everyone with water: buckets, water pistols, even from balconies. Staying dry outdoors is nearly impossible. It used to be said that a girl who got soaked would marry that year.'},
  {k: 'gelenek', pl: 'imieniny', say: 'i-mye-Nİ-nı', tr: 'isim günü', en: 'name day',
    st: 'Takvimde her ismin bir günü vardır ve geleneksel olarak doğum günü kadar kutlanır. Takvimlerde günün isimleri yazar; o gün o isimdeki herkes tebrik edilir.',
    se: 'Every name has its own day in the calendar, traditionally celebrated as much as a birthday. Calendars print the day’s names, and everyone with that name gets congratulated.'},
  {k: 'gelenek', pl: 'sto lat', say: 'sto lat', tr: '“yüz yıl” şarkısı', en: 'the “hundred years” song',
    st: 'Doğum günlerinde, düğünlerde, hatta maç kazanınca söylenen şarkı: “Sto lat, sto lat, niech żyje, żyje nam!” yani “Yüz yıl, yüz yıl yaşasın!” Polonya’da bunu duymadan bir kutlama bitmez.',
    se: 'The song for birthdays, weddings, even sports wins: “Sto lat, sto lat, niech żyje, żyje nam!”, “A hundred years, may they live a hundred years!” No Polish celebration ends without it.'}
];
