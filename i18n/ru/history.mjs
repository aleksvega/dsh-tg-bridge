// RU strings for the history export.
//
// Same table format as branch.mjs — one feature, one file, one diff.
export default {
  'ctrl.help.about.history': 'Выгружает всю историю темы одним markdown-файлом: ходы и ответы по порядку, без шума инструментов. Удобно читать и хранить на телефоне.',
  'ctrl.history.noSession': 'В этой теме ещё нет сессии — историю брать неоткуда.',
  'ctrl.history.working': 'Собираю историю темы в файл…',
  'ctrl.history.empty': 'В сессии ещё нет ходов.',
  'ctrl.history.title': 'История · сессия {id} · {n} ход(ов)',
  'ctrl.history.turn': 'Ход',
  'ctrl.history.user': 'Пользователь',
  'ctrl.history.answer': 'Ответ',
  'ctrl.history.silent': '— без текста',
  'ctrl.history.failed': 'Не удалось записать файл истории.',
  'ctrl.history.pathOnly': 'Файл готов: {path}',
  'ctrl.history.caption': 'История сессии {id} · {n} ход(ов)',
  'ctrl.history.sendFailed': 'Отправить файл не вышло ({error}). Он лежит здесь: {path}',
  'ctrl.help.about.file': 'Шлёт последний ответ темы markdown-файлом: сохранить, переслать, читать с ноутбука. Сам ответ по-прежнему приходит в чат — это тот же текст, но в файле.',
  'ctrl.file.noSession': 'В этой теме ещё нет сессии — брать ответ неоткуда.',
  'ctrl.file.empty': 'В последнем ходе не было текста, выгружать нечего.',
  'ctrl.file.failed': 'Не удалось записать файл с ответом.',
  'ctrl.file.pathOnly': 'Файл готов: {path}',
  'ctrl.file.caption': 'Последний ответ · {n} знаков',
  'ctrl.file.sendFailed': 'Отправить файл не вышло ({error}). Он лежит здесь: {path}',
  // The menu row, kept with the command's other strings: `ctrl.mjs` is at the
  // 500-line ceiling the size test enforces, and one file per feature is the
  // rule that keeps a locale reviewable.
  'menu.cmd.file': 'Последний ответ файлом .md: /file',
};
