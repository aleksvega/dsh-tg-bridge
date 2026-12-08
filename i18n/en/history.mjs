// EN strings for the history export.
//
// Same table format as branch.mjs — one feature, one file, one diff.
export default {
  'ctrl.help.about.history': 'Exports this topic\u2019s whole history as one markdown file: turns and answers in order, no tool noise. Easy to read and keep on a phone.',
  'ctrl.history.noSession': 'There is no session in this topic yet \u2014 no history to export.',
  'ctrl.history.working': 'Collecting the topic history into a file…',
  'ctrl.history.empty': 'The session has no turns yet.',
  'ctrl.history.title': 'History \u00b7 session {id} \u00b7 {n} turn(s)',
  'ctrl.history.turn': 'Turn',
  'ctrl.history.user': 'User',
  'ctrl.history.answer': 'Answer',
  'ctrl.history.silent': '\u2014 no text',
  'ctrl.history.failed': 'Could not write the history file.',
  'ctrl.history.pathOnly': 'The file is ready: {path}',
  'ctrl.history.caption': 'Session history {id} \u00b7 {n} turn(s)',
  'ctrl.history.sendFailed': 'Could not send the file ({error}). It is at: {path}',
  'ctrl.help.about.file': 'Sends the last answer of this topic as a markdown file: worth keeping, forwarding or reading on a laptop. The answer itself still arrives in the chat \u2014 this is the same text, filed.',
  'ctrl.file.noSession': 'There is no session in this topic yet \u2014 no answer to take.',
  'ctrl.file.empty': 'The last turn left no text, so there is nothing to file.',
  'ctrl.file.failed': 'Could not write the answer file.',
  'ctrl.file.pathOnly': 'The file is ready: {path}',
  'ctrl.file.caption': 'Last answer \u00b7 {n} characters',
  'ctrl.file.sendFailed': 'Could not send the file ({error}). It is at: {path}',
  // The menu row, kept with the command's other strings: `ctrl.mjs` is at the
  // 500-line ceiling the size test enforces, and one file per feature is the
  // rule that keeps a locale reviewable.
  'menu.cmd.file': 'The last answer as a .md file: /file',
};
