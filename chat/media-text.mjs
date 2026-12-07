// Small text files travel as content, not as a path.
//
// A mid-turn steer cannot make the running model open a file, and even an idle
// turn pays a tool call for it, so the bridge pastes the text in. Binary and
// oversized files keep the old path-only behaviour.
import { readFileSync } from 'node:fs';
import { t } from '../core/i18n.mjs';

export const TEXTUAL_EXT = new Set([
  'txt', 'text', 'md', 'markdown', 'csv', 'tsv', 'json', 'jsonl', 'yml', 'yaml', 'log',
  'ini', 'cfg', 'conf', 'toml', 'xml', 'html', 'htm', 'css', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx',
  'py', 'rb', 'go', 'rs', 'java', 'kt', 'c', 'h', 'cpp', 'hpp', 'cs', 'php', 'lua', 'sh', 'ps1',
  'bat', 'cmd', 'sql', 'env', 'properties', 'srt', 'vtt', 'diff', 'patch',
]);

// What a document is, in the only sense the turn cares about: how do I read it?
// A path and a mime type are facts, not instructions — a model handed "file:
// report.pdf (application/pdf)" either answers about the path or declares it
// cannot open PDFs, and both are the bridge's fault, not the model's.
const IMAGE_EXT = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tif', 'tiff', 'avif', 'heic']);
const OFFICE_EXT = new Set(['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'ods', 'odp', 'rtf', 'epub']);
const ARCHIVE_EXT = new Set(['zip', '7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'xz']);

/** `image` | `office` | `archive` | `text` | `other`. */
export function documentKind(name = '', mime = '') {
  const ext = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  const type = String(mime || '').toLowerCase();
  if (type.startsWith('image/') || IMAGE_EXT.has(ext)) return 'image';
  if (type === 'application/pdf' || OFFICE_EXT.has(ext)) return 'office';
  if (ARCHIVE_EXT.has(ext)) return 'archive';
  if (TEXTUAL_EXT.has(ext) || type.startsWith('text/') || type === 'application/json') return 'text';
  return 'other';
}

/**
 * The sentence that tells the turn how to open the file it was handed.
 *
 * Sent only when the text was not pasted in: a file already in the prompt needs
 * no route to itself. Short by design — one instruction, naming the tool.
 */
export function documentHint(kind, lang = 'en') {
  if (kind === 'image') return t(lang, 'prompt.fileImage');
  if (kind === 'office') return t(lang, 'prompt.fileOffice');
  if (kind === 'archive') return t(lang, 'prompt.fileArchive');
  if (kind === 'text') return t(lang, 'prompt.fileReadText');
  return t(lang, 'prompt.fileOther');
}

// Two attached documents at the old 60 000-char cap made one 72 000-char
// prompt, and the OS refused to launch the turn at all: the task travels on
// the command line, and Windows cuts that at 32 767. An excerpt of a few
// kilobytes is still a whole screen of steer context, and the full file
// waits on disk with its path already in the message.
export const INLINE_LIMIT = 8_000;

/**
 * Text body of a small text file, or '' when the file is not worth inlining.
 * Truncation is stated in the body so the model knows the file continues.
 */
export function inlineText(path, name, limit = INLINE_LIMIT) {
  const ext = (name.includes('.') ? name.split('.').pop() : '').toLowerCase();
  if (!TEXTUAL_EXT.has(ext)) return '';
  try {
    const buf = readFileSync(path);
    if (buf.length > limit) {
      return `${buf.subarray(0, limit).toString('utf8')}\n… [truncated: ${limit} of ${buf.length} bytes]`;
    }
    return buf.toString('utf8');
  } catch {
    return '';
  }
}
