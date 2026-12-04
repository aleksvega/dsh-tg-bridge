// The reading cards: what this session is, which model answers, and how it answers.
//
// One group of the `/` surface. `control.mjs` owns the dispatch and this file
// owns the commands, so a change to `/agents` no longer touches `/update`.
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, copyFileSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { t, LANGS, normalizeLang } from '../core/i18n.mjs';
import { helpLines } from '../chat/help-sections.mjs';
import { addTask, clearGoal, doneTask, editTask, finishGoal, goalOf, progressOf, reopenGoal, removeTask, setGoal } from '../work/goals.mjs';
import { lastTurnReasoning, lastTurnReasoningSteps, lastTurnText, reasoningMarkdown, sessionFile, sessionReasoningSteps, sessionStats } from '../chat/thoughts.mjs';
import { parseAgentPresets, parseModelSelection, parsePermissionPresets, parseReasoningEfforts, parseSubagentFleet, parseSubagentRows } from '../profile/agents.mjs';
import { setRowConfig, unsetRowConfig } from '../profile/profile-edit.mjs';
import { parseReminder, stampAt, upcoming } from '../work/reminders.mjs';
import { AgentsetStore, emptySet, slugId } from '../profile/agentsets.mjs';
import { SETTINGS_PAGES, cardPin, renderSettingsCard, settingsCurrent } from '../profile/settings-card.mjs';
import { applyFork, planFork, planRewind } from '../work/rewind.mjs';
import { cutSession, isRewindPress } from '../work/rewind-buttons.mjs';
import { renderRewindCard, renderRewindUsage } from '../work/rewind-card.mjs';
import { MENU_GROUPS, commandForName, renderPanel, replyKeyboard } from '../chat/menu-card.mjs';
import { explainCommand } from '../chat/help-explain.mjs';
import { profileValues, resolveSettings } from '../profile/settings.mjs';
import { UPDATE_DEFAULTS, describeUpdate, modeChange, updateState } from '../core/update-policy.mjs';
import { isNewer, pluginInfo, rowLine, searchPlugins } from '../chat/plugin-search.mjs';
import { COMMAND_ALIASES, CONTROL_COMMANDS, DOCUMENTED_COMMANDS } from '../chat/commands-registry.mjs';
import { APP, CLI_JS, DSH_CMD, DSH_HOME, EXE, HOME, PROFILES, THOUGHT_DIR } from '../core/paths.mjs';
import { read, readJson, patchPath, pkgPath, OVERLAY_MARK, modelsOf, modelOf, windowOf, modelIndent, depthOf, modelsReport, disabledIds, setDisabled, writePatch } from './models.mjs';
import { handleModelCommand } from './cmd-model.mjs';
import { balanceCard } from './cmd-balance.mjs';
import { topicRoute } from './topic-route.mjs';
import { listPids, waitForExit, waitForStart, pluginsOf, bundleRowIds, addBundle, removeBundle, createProfile, dshPlugin } from './plugins.mjs';
import { cwdSlug, bareId, stamp, recentSessions, sessionTitle } from './sessions.mjs';
import { agentsOf, fleetOf, patchRows, skillsOf, AGENTS, PERSONA_HEADING, soulOf, setSoul } from './agents.mjs';
import { fmt, AGENTSETS, agentset, agentsetOf, profileRowOf, bindAgentset, agentsetCard, agentsetKeyboard } from './agentsets.mjs';
import { taskKeyboard, goalView, taskView, filterLogLines } from './tasks.mjs';
import { reasoningMode } from '../chat/notes.mjs';
import { saveConfig, saveState } from '../core/state.mjs';
import { updatePolicy, bridgeRoot, copyRelease, installRelease, bridgeVersion, newestModuleMtime, npmLatest, npmLatestAsync } from './release.mjs';
import { presetOf } from '../profile/profile-view.mjs';
import { costReport } from '../model/cost.mjs';
import { loadPrices } from '../model/price-cache.mjs';

/**
 * Where a `/pin` argument writes.
 *
 * `all` is the second word, and its absence is not the same thing: without it
 * the switch belongs to the topic it was typed in, with it the switch is the
 * install default every other topic falls back to. The settings card needed the
 * second form -- one row that spoke for the whole chat -- and had only the
 * first, which is why a tick in it changed nothing anywhere else.
 */
export function pinScope(arg, key = '') {
  const words = String(arg || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const mode = { on: 'on', off: 'off' }[words[0]];
  if (!mode || words.length > 2) return null;
  if (words.length === 2 && words[1] !== 'all') return null;
  return { key: words[1] === 'all' ? '' : key, mode };
}

export async function handleViewCommands(ctx) {
  const { command, arg, send, reply, log, profile, state, key, config, lang: rawLang } = ctx;
  // The topic's language, then the config default, then English. Never Russian:
  // a group that has no opinion still must not guess a language.
  const lang = normalizeLang(rawLang) || normalizeLang(config?.lang) || 'en';
  const say = (text, extra) => (extra ? reply(text, extra) : reply(text));
  const activeProfile = profile || config.profile || 'headless';
  const effective = ctx.effective || command;
  switch (effective) {
    case '/status': {
      const head = modelOf(activeProfile);
      const active = ctx.activeTurns ? ctx.activeTurns.size : 0;
      // A card, not a key dump: the identity first, then what the session is
      // doing, then the environment. Numbers are the ones a person asks for
      // ("how much context is left", "how big is this session").
      const sessionId = state.sessions[key] || '';
      const stats = sessionId ? sessionStats(sessionFile(join(DSH_HOME, 'sessions'), sessionId)) : null;
      const title = sessionId ? (state.titles?.[key] || sessionTitle(sessionId)) : '';
      const lines = [t(lang, 'ctrl.status.head')];
      lines.push(t(lang, 'ctrl.status.session', { id: sessionId || t(lang, 'ctrl.session.none') }));
      if (title) lines.push(t(lang, 'ctrl.status.title', { title }));
      lines.push(t(lang, 'ctrl.status.profile', { name: activeProfile, route: `${head.provider}/${head.model}` }));
      // Only when the topic is not on the profile's route: two identical lines
      // would make the difference look bigger than it is, and the default line
      // above already says what the profile serves.
      const own = topicRoute({ state, config, key });
      if (own.source === 'topic') {
        lines.push(t(lang, 'ctrl.status.modelTopic', { route: `${own.provider}/${own.model}` }));
      }
      lines.push(t(lang, 'ctrl.status.thread', { name: ctx.threadId || t(lang, 'ctrl.status.threadDefault') }));
      if (stats?.createdAt) lines.push(t(lang, 'ctrl.status.created', { when: stamp(stats.createdAt) }));
      if (stats?.lastActivity) lines.push(t(lang, 'ctrl.status.activity', { when: stamp(stats.lastActivity) }));
      if (stats?.contextTokens) {
        // The window belongs to the profile that answered, not to this bridge's
        // config: read it where the harness reads it, and say "unknown" only when
        // the profile really does not declare one.
        const window = windowOf(activeProfile, stats.model || head.model);
        lines.push(window
          ? t(lang, 'ctrl.status.context', {
            now: stats.contextTokens.toLocaleString('en-US'),
            max: window.toLocaleString('en-US'),
            pct: Math.round((stats.contextTokens / window) * 100),
          })
          : t(lang, 'ctrl.status.contextNoWindow', { now: stats.contextTokens.toLocaleString('en-US') }));
      }
      if (stats?.lifetimeTokens) {
        lines.push(t(lang, 'ctrl.status.lifetime', { n: stats.lifetimeTokens.toLocaleString('en-US') }));
      }
      if (stats?.turns) lines.push(t(lang, 'ctrl.status.steps', { n: stats.turns }));
      lines.push(t(lang, 'ctrl.status.turns', {
        n: active,
        state: active > 0 ? t(lang, 'ctrl.status.running') : t(lang, 'ctrl.status.idle'),
      }));
      lines.push(t(lang, 'ctrl.status.notes', {
        state: t(lang, `msg.reasoningMode.${reasoningMode(state, config, key)}`),
      }));
      lines.push(t(lang, 'ctrl.status.skills', { n: skillsOf().length }));
      // This line used to print the desktop profile's route and bundle count.
      // Both facts were true and both were about the install, printed inside a
      // card about one topic: the card said "Профиль: headless (acme/...)"
      // four lines up and then named a wikivibe desktop route, which reads as if
      // the topic answered there. Nothing about the desktop app belongs in a
      // per-topic card; the count is the one this topic's own profile has.
      const here = pluginsOf(activeProfile);
      lines.push(t(lang, 'ctrl.status.ui', { profile: activeProfile, n: here.bundles.length }));
      const currentGoal = goalOf(state, key);
      if (currentGoal) {
        const { done, total } = progressOf(currentGoal);
        lines.push(t(lang, 'status.goal', {
          done, total, text: currentGoal.text.length > 60 ? `${currentGoal.text.slice(0, 59)}…` : currentGoal.text,
        }));
      }
      lines.push(`DSH_HOME: ${DSH_HOME}`);
      say(lines.join('\n'));
      return true;
    }
    case '/models': {
      say(modelsReport(lang, activeProfile));
      return true;
    }
    case '/model':
      // The command lives in its own module: a card, a scope check and two
      // writers is more than a dispatch table should carry.
      return handleModelCommand({ ...ctx, say, lang, profile: activeProfile });
    case '/profile': {
      // The GUI lets a person build a profile per kind of work; the same switch
      // belongs here, per topic. A new profile is a copy of a shipped template,
      // dependencies are installed on its first turn.
      const [action = '', verb = '', template = ''] = String(arg || '').trim().split(/\s+/).filter(Boolean);
      // A fresh install has no `profiles/` until DSH writes one, and
      // `readdirSync` on a missing directory throws: `/profile` answered a
      // brand-new machine with an exception instead of the list of nothing.
      const profiles = (existsSync(PROFILES) ? readdirSync(PROFILES, { withFileTypes: true }) : [])
        .filter((entry) => entry.isDirectory() && existsSync(join(PROFILES, entry.name, 'cordis.patch.yml')))
        // Overlay profiles are generated per model (photo turns and fallbacks)
        // and carry a marker row; they are an implementation detail, not a
        // place a person switches a topic to.
        .filter((entry) => !read(join(PROFILES, entry.name, 'cordis.patch.yml')).includes(OVERLAY_MARK))
        // Per-topic routes are generated too, one per topic choice, and their
        // names say so. Listing them would bury the profiles a person actually
        // made under copies this bridge made for it.
        .filter((entry) => !entry.name.includes('-route-'))
        .map((entry) => entry.name)
        .sort();
      const bound = state.profiles?.[key];

      if (!action) {
        const name = bound ? activeProfile : `${activeProfile}${t(lang, 'profile.default')}`;
        say([
          t(lang, 'profile.current', { name }),
          t(lang, 'profile.available', { list: profiles.join(', ') }),
          t(lang, 'profile.hint'),
        ].join('\n'));
        return true;
      }

      if (action === 'show') {
        // One card per profile: what it runs, what it carries, who may delegate.
        // `/profile` alone answers "which one am I on"; this answers "should I
        // switch to it", which is the question a person asks next.
        const name = verb || bound || activeProfile;
        if (!profiles.includes(name)) {
          say(t(lang, 'profile.unknown', { name, list: profiles.join(', ') }));
          return true;
        }
        const pkg = pluginsOf(name);
        const route = modelOf(name);
        const { rows, selection } = agentsOf(name);
        say([
          t(lang, 'ctrl.profile.title', { name }),
          t(lang, 'ctrl.profile.model', { route: `${route.provider}/${route.model}` }),
          t(lang, 'ctrl.profile.plugins', { n: patchRows(name), off: pkg.disabled.length }),
          t(lang, 'ctrl.profile.bundles', { n: pkg.bundles.length }),
          t(lang, 'ctrl.profile.agents', { n: rows.length, routes: selection ? selection.allowed.length : 0 }),
          t(lang, 'ctrl.profile.file', { path: join(PROFILES, name, 'cordis.patch.yml') }),
        ].join('\n'));
        return true;
      }

      if (action === 'new') {
        const from = template || 'headless';
        if (!verb || !/^[a-z0-9][a-z0-9-]{1,30}$/.test(verb)) {
          say(t(lang, 'profile.badName'));
          return true;
        }
        if (!profiles.includes(from)) {
          say(t(lang, 'profile.unknownTemplate', { name: from, list: profiles.join(', ') }));
          return true;
        }
        if (profiles.includes(verb)) {
          say(t(lang, 'profile.exists', { name: verb }));
          return true;
        }
        if (!(await createProfile(verb, from))) {
          say(t(lang, 'profile.createFailed', { name: verb }));
          return true;
        }
        state.profiles = state.profiles || {};
        state.profiles[key] = verb;
        ctx.saveState();
        say(t(lang, 'profile.created', { name: verb, template: from }));
        return true;
      }

      if (action === 'default') {
        if (state.profiles) delete state.profiles[key];
        ctx.saveState();
        say(t(lang, 'profile.set', { name: config.profile || 'headless', route: 'install default' }));
        return true;
      }

      if (!profiles.includes(action)) {
        say(t(lang, 'profile.unknown', { name: action, list: profiles.join(', ') }));
        return true;
      }
      state.profiles = state.profiles || {};
      state.profiles[key] = action;
      ctx.saveState();
      const head = modelOf(action);
      say(t(lang, 'profile.set', { name: action, route: `${head.provider}/${head.model}` }));
      return true;
    }
    case '/settings': {
      // The same switches, drawn: one card, four tabs, every button equal to the
      // command a person would type. A button press carries `m:<row>[:<value>]`
      // and `bridge.mjs` answers it by rendering the same card again — the card
      // is a view of the commands, never a second implementation of them.
      const page = String(arg || '').trim().split(/\s+/)[0].toLowerCase();
      if (page && !SETTINGS_PAGES.includes(page)) {
        say(t(lang, 'ctrl.settings.usage'));
        return true;
      }
      // The preset the topic actually starts in comes from the profile it boots,
      // which for a bound topic is a derived copy — not the install's profile.
      let permission = null;
      try {
        permission = presetOf(key);
      } catch {
        permission = null;
      }
      const current = {
        ...settingsCurrent({ config, state, key }),
        permissions: permission ? { profile: permission.profile, preset: permission.preset?.id || '' } : null,
      };
      const bound = agentsetOf(state, key);
      const card = renderSettingsCard({
        page: SETTINGS_PAGES.includes(page) ? page : 'reply',
        t: (k, vars) => t(lang, k, vars),
        current,
        updateMode: updatePolicy(state).mode,
        bound,
      });
      say(card.text, { keyboard: card.keyboard });
      return true;
    }
    case '/lang': {
      const wanted = normalizeLang((arg || '').trim());
      if (!wanted) {
        say(t(lang, 'ctrl.lang.state', {
          lang: state.lang?.[key] || config.lang || t(lang, 'ctrl.lang.auto'),
          list: LANGS.join(', '),
        }));
        return true;
      }
      state.lang = state.lang || {};
      state.lang[key] = wanted;
      ctx.saveState();
      say(t(wanted, 'msg.langSet'));
      return true;
    }
    case '/reasoning': {
      // One switch for "how much of the decision trail reaches me": off, the
      // progress card, or the chat itself. Anything else prints the current
      // state, so a bare /reasoning never guesses.
      //
      // Two scopes, because the question has two answers: a topic you want to
      // watch closely and every other topic that should stay quiet. `all` sets
      // the default the other topics inherit; without it the change is this
      // topic only, which is the smaller change and the safer default.
      const words = String(arg || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
      const global = words.length > 1 && (words[1] === 'all' || words[1] === 'global');
      const wanted = words[0] || '';
      const mode = reasoningMode(state, config, key);
      const next = { on: 'card', card: 'card', chat: 'chat', off: 'off' }[wanted];
      if (!next) {
        say(t(lang, global ? 'msg.reasoningGlobalState' : 'msg.reasoningState', {
          state: t(lang, `msg.reasoningMode.${mode}`),
          all: t(lang, `msg.reasoningMode.${reasoningMode(state, config, '')}`),
        }));
        return true;
      }
      if (global) {
        // The default lives in the config, not in state: it is what a topic with
        // no opinion reads, and it has to survive a cleared state.json.
        config.reasoning = next;
        ctx.saveConfig?.() ?? saveConfig();
      } else {
        state.reasoning = state.reasoning || {};
        // `on` is the old spelling of the card and stays accepted: it is the word
        // the previous release printed, and a chat is full of those instructions.
        state.reasoning[key] = next;
      }
      ctx.saveState();
      const suffix = global ? 'All' : next === 'off' ? 'Off' : next === 'chat' ? 'Chat' : 'On';
      say(t(lang, `msg.reasoning${suffix}`));
      if (global) say(t(lang, 'msg.reasoningTopicWins'));
      return true;
    }
    case '/pin': {
      // The progress card is pinned while its turn runs, so getting back to the
      // numbers is one tap instead of a scroll. Off by default: pinning someone's
      // chat uninvited is not a favour, and a group needs the right to pin.
      const write = pinScope(arg, key);
      if (!write) {
        const mode = cardPin(state, config, key);
        const stateAll = cardPin(state, config, '');
        say(t(lang, 'msg.pinState', { state: t(lang, `msg.pinMode.${mode}`), stateAll: t(lang, `msg.pinMode.${stateAll}`) }));
        return true;
      }
      state.pin = state.pin || {};
      state.pin[write.key] = write.mode;
      ctx.saveState();
      const suffix = write.key === '' ? 'All' : '';
      say(t(lang, `msg.pin${write.mode === 'on' ? 'On' : 'Off'}${suffix}`));
      return true;
    }
    case '/thoughts': {
      // The model's reasoning, read from the session log. Text by default (short,
      // ephemeral, deletes itself); `file` and `all` write a Markdown log and send
      // it as a document, because a five-hour turn is megabytes of text that no
      // chat message can hold; `off` keeps the block out of the panel entirely.
      const mode = String(arg || '').trim().toLowerCase();

      if (mode === 'off' || mode === 'on') {
        state.thinkBlock = state.thinkBlock || {};
        // `on` now names the text explicitly: the default is the counter, so
        // deleting the key would turn the block off instead of on.
        if (mode === 'off') state.thinkBlock[key] = 'counter';
        else state.thinkBlock[key] = 'block';
        ctx.saveState?.();
        say(t(lang, mode === 'off' ? 'ctrl.thoughts.off' : 'ctrl.thoughts.on'));
        return true;
      }

      const sessionId = ctx.state.sessions?.[key];
      if (!sessionId) {
        say(t(lang, 'ctrl.thoughts.noSession'));
        return true;
      }
      const file = sessionFile(join(DSH_HOME, 'sessions'), sessionId);

      if (mode === 'file' || mode === 'all') {
        const turns = mode === 'all'
          ? sessionReasoningSteps(file).map((turn, index) => ({ title: t(lang, 'ctrl.thoughts.turn', { n: index + 1 }), steps: turn.steps }))
          : [{ steps: lastTurnReasoningSteps(file) }];
        const steps = turns.reduce((sum, turn) => sum + turn.steps.length, 0);
        const chars = turns.reduce((sum, turn) => sum + turn.steps.reduce((n, step) => n + step.length, 0), 0);
        if (!steps) {
          say(t(lang, 'ctrl.thoughts.none'));
          return true;
        }
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const stamp = date.replace(/[ :]/g, '-');
        const path = join(THOUGHT_DIR, `reasoning-${stamp}-${mode}.md`);
        try {
          mkdirSync(THOUGHT_DIR, { recursive: true });
          writeFileSync(path, reasoningMarkdown({
            title: t(lang, mode === 'all' ? 'ctrl.thoughts.fileTitleAll' : 'ctrl.thoughts.fileTitleLast'),
            meta: [date, t(lang, 'ctrl.thoughts.fileMeta', { steps, chars, turns: turns.length })],
            stepTitle: t(lang, 'ctrl.thoughts.step'),
            turns,
          }), 'utf8');
          // A log is a keepsake, not an archive: a week is plenty and the dir
          // does not grow without bound.
          for (const name of readdirSync(THOUGHT_DIR)) {
            if (!name.startsWith('reasoning-')) continue;
            const old = join(THOUGHT_DIR, name);
            try {
              if (Date.now() - statSync(old).mtimeMs > 7 * 86400000) rmSync(old, { force: true });
            } catch {}
          }
          if (ctx.sendFile) {
            await ctx.sendFile(path, t(lang, 'ctrl.thoughts.fileCaption', { chars, steps }));
            return true;
          }
          // No file transport in this context (tests): the log still leaves as text.
          say(`${t(lang, 'ctrl.thoughts.fileCaption', { chars, steps })}\n\n${readFileSync(path, 'utf8').slice(0, 3200)}`);
          return true;
        } catch (error) {
          say(t(lang, 'ctrl.thoughts.fileError', { error: String(error.message).slice(0, 120) }));
          return true;
        }
      }

      const brief = ctx.ephemeral || ((out) => say(out));
      const text = file ? lastTurnReasoning(file, { maxChars: 20000 }) : '';
      if (!text) {
        // Not every turn plans: a one-word answer has no reasoning part at all.
        // Saying "here is what the last turn answered" beats a dead end that
        // looks like a broken command.
        const answered = file ? lastTurnText(file, { maxChars: 1200 }) : '';
        brief(answered
          ? `${t(lang, 'ctrl.thoughts.none')}\n\n${t(lang, 'ctrl.thoughts.lastAnswer')}\n\n${answered}\n\n${t(lang, 'ctrl.thoughts.hint')}`
          : `${t(lang, 'ctrl.thoughts.none')}\n\n${t(lang, 'ctrl.thoughts.hint')}`);
        return true;
      }
      // A message caps at 4096 characters; a long plan goes out in parts instead
      // of being cut at the first one with a "…" that hides the rest.
      const title = t(lang, 'ctrl.thoughts.title', { chars: text.length });
      const parts = [];
      for (let at = 0; at < text.length; at += 3600) parts.push(text.slice(at, at + 3600));
      parts.forEach((part, index) => {
        const last = index === parts.length - 1;
        const head = parts.length > 1 ? `${title} (${index + 1}/${parts.length})` : title;
        brief(`${head}\n\n${part}${last ? `\n\n${t(lang, 'ctrl.thoughts.hint')}` : ''}`);
      });
      return true;
    }
    case '/cost': {
      // The session's own bill, not the catalog's prices. The catalog is read
      // from disk and never fetched here: `/prices` is the command that pays
      // for a fetch, and this one answers instantly with what it finds.
      const sessionId = state.sessions[key] || '';
      const stats = sessionId ? sessionStats(sessionFile(join(DSH_HOME, 'sessions'), sessionId)) : null;
      const { at, models } = loadPrices();
      say(costReport({ stats, route: modelOf(activeProfile), lang, models, cacheAt: at, t }));
      return true;
    }
    case '/balance': {
      // The only command that asks the provider directly: a number is what turns
      // "it fell over to another route again" into a decision to top up or not.
      say(await balanceCard({ profile: activeProfile, lang, t }));
      return true;
    }
    case '/prices': {
      if (!ctx.prices) {
        say(t(lang, 'ctrl.prices.unsupported'));
        return true;
      }
      try {
        const text = await ctx.prices(arg);
        say(text);
      } catch (error) {
        say(t(lang, 'ctrl.prices.failed', { err: error.message }));
      }
      return true;
    }
    case '/help': {
      // One translated body keeps the help in step with the menu; the Russian
      // text stays as the fallback when a key is missing.
      const helpLang = lang;
      // `/help <command>` answers about one command: the list alone forced a
      // reader to guess which of /task and /tasks they wanted, and the pairs
      // that look alike are exactly the ones worth a sentence each.
      const about = String(arg || '').trim().toLowerCase().replace(/^\//, '');
      if (about) {
        const lines = explainCommand(about, helpLang, t);
        if (lines) {
          say(lines);
          return true;
        }
        say(t(helpLang, 'ctrl.help.unknown', { name: about }));
        return true;
      }
      say(helpLines((k, vars) => t(helpLang, k, vars)).join('\n'));
      return true;
    }
    default:
      return false;
  }
}
