"use strict";
const MestoJazyky = {
  "sk": {
    "meno": "Slovenčina",
    "vyber": "Vyber si jazyk",
    "vek": "Koľko máš rokov?",
    "roky": "Tvoj vek v rokoch",
    "rocnik": "Školský ročník",
    "vstup": "Vstúpiť do mesta",
    "spat": "Zmeniť jazyk",
    "platnyVek": "Zadaj vek ako kladné celé číslo.",
    "pokyn": "Zadaj svoj vek a skontroluj školský ročník.",
    "zdrojCasu": "Čas zariadenia",
    "cas": "Čas a dátum",
    "pomoc": "Nápoveda",
    "zavriet": "Rozumiem",
    "zvukAno": "Zvuk zapnutý",
    "zvukNie": "Zvuk vypnutý",
    "hudbaAno": "Hudba v pozadí: zapnutá",
    "hudbaNie": "Hudba v pozadí: vypnutá"
  },
  "en": {
    "meno": "English",
    "vyber": "Choose your language",
    "vek": "How old are you?",
    "roky": "Your age in years",
    "rocnik": "School grade",
    "vstup": "Enter town",
    "spat": "Change language",
    "platnyVek": "Enter your age as a positive whole number.",
    "pokyn": "Enter your age and check your school grade.",
    "zdrojCasu": "Device time",
    "cas": "Time and date",
    "pomoc": "Help",
    "zavriet": "Got it",
    "zvukAno": "Sound on",
    "zvukNie": "Sound off",
    "hudbaAno": "Background music: on",
    "hudbaNie": "Background music: off"
  },
  "de": {
    "meno": "Deutsch",
    "vyber": "Wähle deine Sprache",
    "vek": "Wie alt bist du?",
    "roky": "Dein Alter in Jahren",
    "rocnik": "Klassenstufe",
    "vstup": "In die Stadt gehen",
    "spat": "Sprache ändern",
    "platnyVek": "Gib dein Alter als positive ganze Zahl ein.",
    "pokyn": "Gib dein Alter ein und prüfe deine Klassenstufe.",
    "zdrojCasu": "Gerätezeit",
    "cas": "Uhrzeit und Datum",
    "pomoc": "Hilfe",
    "zavriet": "Verstanden",
    "zvukAno": "Ton an",
    "zvukNie": "Ton aus",
    "hudbaAno": "Hintergrundmusik: an",
    "hudbaNie": "Hintergrundmusik: aus"
  },
  "ru": {
    "meno": "Русский",
    "vyber": "Выбери язык",
    "vek": "Сколько тебе лет?",
    "roky": "Твой возраст в годах",
    "rocnik": "Класс",
    "vstup": "Войти в город",
    "spat": "Изменить язык",
    "platnyVek": "Введи возраст целым числом больше нуля.",
    "pokyn": "Введи свой возраст и проверь, правильно ли указан класс.",
    "zdrojCasu": "Время устройства",
    "cas": "Время и дата",
    "pomoc": "Подсказка",
    "zavriet": "Понятно",
    "zvukAno": "Звук включён",
    "zvukNie": "Звук выключен",
    "hudbaAno": "Фоновая музыка: вкл.",
    "hudbaNie": "Фоновая музыка: выкл."
  },
  "zh-Hans": {
    "meno": "简体中文",
    "vyber": "请选择语言",
    "vek": "你几岁了？",
    "roky": "你的年龄（周岁）",
    "rocnik": "年级",
    "vstup": "进入小镇",
    "spat": "更换语言",
    "platnyVek": "请输入大于零的整数。",
    "pokyn": "请输入你的年龄，并确认年级。",
    "zdrojCasu": "设备时间",
    "cas": "时间和日期",
    "pomoc": "帮助",
    "zavriet": "知道了",
    "zvukAno": "声音已开启",
    "zvukNie": "声音已关闭",
    "hudbaAno": "背景音乐：开",
    "hudbaNie": "背景音乐：关"
  },
  "ja": {
    "meno": "日本語",
    "vyber": "言語を選んでね",
    "vek": "何歳ですか？",
    "roky": "年齢（歳）",
    "rocnik": "学年",
    "vstup": "町に入る",
    "spat": "言語を変更する",
    "platnyVek": "年齢は1以上の整数で入力してください。",
    "pokyn": "年齢を入力して、学年を確認してください。",
    "zdrojCasu": "端末の時刻",
    "cas": "時刻と日付",
    "pomoc": "ヘルプ",
    "zavriet": "わかった",
    "zvukAno": "音声オン",
    "zvukNie": "音声オフ",
    "hudbaAno": "BGM：オン",
    "hudbaNie": "BGM：オフ"
  },
  "hi": {
    "meno": "हिन्दी",
    "vyber": "अपनी भाषा चुनो",
    "vek": "तुम्हारी उम्र कितनी है?",
    "roky": "उम्र (साल में)",
    "rocnik": "स्कूल की कक्षा",
    "vstup": "नगर में चलो",
    "spat": "भाषा बदलो",
    "platnyVek": "अपनी उम्र शून्य से बड़ी पूरी संख्या में लिखो।",
    "pokyn": "अपनी उम्र लिखो और देखो कि कक्षा सही है।",
    "zdrojCasu": "डिवाइस का समय",
    "cas": "समय और तारीख",
    "pomoc": "मदद",
    "zavriet": "ठीक है",
    "zvukAno": "आवाज़ चालू",
    "zvukNie": "आवाज़ बंद",
    "hudbaAno": "पृष्ठभूमि संगीत: चालू",
    "hudbaNie": "पृष्ठभूमि संगीत: बंद"
  }
};
function nastavenieJazyka(kod) {
  return {jazyk:kod === "sk" ? "sk" : "en", jazykRozhrania:kod, zvolenyJazyk:true};
}
function jazykZariadenia() {
  const zaklad = (globalThis.navigator?.language || "en").toLowerCase().split("-")[0];
  if (zaklad === "zh") return "zh-Hans";
  return Object.hasOwn(MestoJazyky, zaklad) ? zaklad : "en";
}
function kodRozhrania(nastavenia) {
  if (nastavenia.zvolenyJazyk === false) return jazykZariadenia();
  return nastavenia.jazykRozhrania || nastavenia.jazyk;
}
