// ZH strings for the history export.
//
// Same table format as branch.mjs — one feature, one file, one diff.
export default {
  'ctrl.help.about.history': '将本话题的全部历史导出为一个 markdown 文件：按顺序排列的回合与回答，不含工具噪音。适合在手机上阅读和保存。',
  'ctrl.history.noSession': '本话题还没有会话——没有可导出的历史。',
  'ctrl.history.working': '正在把话题历史整理成文件……',
  'ctrl.history.empty': '会话中还没有任何回合。',
  'ctrl.history.title': '历史记录 · 会话 {id} · {n} 回合',
  'ctrl.history.turn': '回合',
  'ctrl.history.user': '用户',
  'ctrl.history.answer': '回答',
  'ctrl.history.silent': '—（无文本）',
  'ctrl.history.failed': '无法写入历史文件。',
  'ctrl.history.pathOnly': '文件已生成：{path}',
  'ctrl.history.caption': '会话历史 {id} · {n} 回合',
  'ctrl.history.sendFailed': '文件发送失败（{error}）。文件位于：{path}',
  'ctrl.help.about.file': '把本话题最后一条回答发成 markdown 文件：便于保存、转发或在电脑上阅读。回答本身仍然在聊天里，这里只是同一份文本的存档。',
  'ctrl.file.noSession': '本话题还没有会话——没有回答可取。',
  'ctrl.file.empty': '最后一个回合没有文字，没有可导出的内容。',
  'ctrl.file.failed': '无法写入回答文件。',
  'ctrl.file.pathOnly': '文件已生成：{path}',
  'ctrl.file.caption': '最后一条回答 · {n} 字',
  'ctrl.file.sendFailed': '文件发送失败（{error}）。文件位于：{path}',
  // The menu row, kept with the command's other strings: `ctrl.mjs` is at the
  // 500-line ceiling the size test enforces, and one file per feature is the
  // rule that keeps a locale reviewable.
  'menu.cmd.file': '把最后一条回答存成 .md 文件：/file',
};
