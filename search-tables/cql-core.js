/**
 * DataDock Labs — Pure Deterministic Confluence Cloud CQL Core
 * Zero external dependencies. Works in modern browsers (ES module + window.DataDockCqlCore)
 * and Node.js (`node --test`).
 */

export const KNOWN_FIELDS = Object.freeze([
  'space',
  'type',
  'label',
  'title',
  'text',
  'creator',
  'contributor',
  'mention',
  'watcher',
  'favourite',
  'favorite',
  'lastModified',
  'created',
  'ancestor',
  'parent',
  'id',
  'status',
  'content',
  'macro',
  'container',
]);

export const ORDERABLE_FIELDS = Object.freeze([
  'title',
  'created',
  'lastModified',
  'space',
  'type',
  'creator',
  'id',
]);

export const COMPARISON_OPERATORS = Object.freeze([
  '=',
  '!=',
  '~',
  '!~',
  '>',
  '>=',
  '<',
  '<=',
  'IN',
  'NOT IN',
]);

const FIELD_MAP = new Map(KNOWN_FIELDS.map((f) => [f.toLowerCase(), f]));
const DATE_FIELDS = new Set(['lastmodified', 'created']);
const TEXT_FIELDS = new Set(['text']);
const KEYWORD_SET = new Set(['AND', 'OR', 'NOT', 'IN', 'ORDER', 'BY', 'ASC', 'DESC']);
const LOGICAL_OPS = new Set(['AND', 'OR']);
const SYMBOL_COMP_OPS = new Set(['=', '!=', '~', '!~', '>', '>=', '<', '<=']);

const ZERO_ARG_FUNCTIONS = new Map([
  ['currentuser', 'currentUser'],
  ['currentspace', 'currentSpace'],
]);

const DATE_FUNCTIONS = new Map([
  ['now', 'now'],
  ['startofday', 'startOfDay'],
  ['endofday', 'endOfDay'],
  ['startofweek', 'startOfWeek'],
  ['endofweek', 'endOfWeek'],
  ['startofmonth', 'startOfMonth'],
  ['endofmonth', 'endOfMonth'],
  ['startofyear', 'startOfYear'],
  ['endofyear', 'endOfYear'],
]);

const RELATIVE_OFFSET_RE = /^[+-]?\d+[yMwdhm]$/;
const RELATIVE_OFFSET_LOOSE_RE = /^[+-]?\d+[yMwdhm]$/i;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/;
const QUOTED_FUNC_RE = /^(currentuser|currentspace|now|startofday|endofday|startofweek|endofweek|startofmonth|endofmonth|startofyear|endofyear)\(.*\)$/i;

export const PRESETS = Object.freeze([
  {
    id: 'stale-90d',
    title: 'Stale docs (>90 days)',
    category: 'Maintenance',
    description: 'Pages in the current space not modified in the last 90 days, oldest first.',
    cql: 'type = page AND space = currentSpace() AND lastModified < now("-90d") ORDER BY lastModified ASC',
    builderOptions: {
      space: 'currentSpace()',
      type: ['page'],
      updatedWithinDays: 90,
      updatedMode: 'older',
      orderBy: 'lastModified',
      orderDir: 'ASC',
    },
  },
  {
    id: 'label-report',
    title: 'Label content report',
    category: 'Reporting',
    description: 'All pages tagged with a specific label, sorted by most recently updated.',
    cql: 'type = page AND label = "release-notes" ORDER BY lastModified DESC',
    builderOptions: {
      type: ['page'],
      labels: 'release-notes',
      labelMatch: 'any',
      orderBy: 'lastModified',
      orderDir: 'DESC',
    },
  },
  {
    id: 'recent-in-space',
    title: 'Recently updated in space (14d)',
    category: 'Activity',
    description: 'Pages and blog posts updated in the current space within the past two weeks.',
    cql: 'type IN (page, blogpost) AND space = currentSpace() AND lastModified >= now("-14d") ORDER BY lastModified DESC',
    builderOptions: {
      space: 'currentSpace()',
      type: ['page', 'blogpost'],
      updatedWithinDays: 14,
      updatedMode: 'within',
      orderBy: 'lastModified',
      orderDir: 'DESC',
    },
  },
  {
    id: 'audit-by-creator',
    title: 'Audit pages by creator',
    category: 'Governance',
    description: 'Pages created by the current viewer (swap currentUser() for an account ID or username).',
    cql: 'type = page AND creator = currentUser() ORDER BY created DESC',
    builderOptions: {
      type: ['page'],
      creator: 'currentUser()',
      orderBy: 'created',
      orderDir: 'DESC',
    },
  },
  {
    id: 'connect-macro-inventory',
    title: 'Connect macro inventory (EOL)',
    category: 'Migration',
    description: 'Locate every page using a legacy Connect macro name before 31 January 2027.',
    cql: 'macro = "old-macro-name" ORDER BY title ASC',
    builderOptions: {
      macro: 'old-macro-name',
      orderBy: 'title',
      orderDir: 'ASC',
    },
  },
  {
    id: 'status-review',
    title: 'Archived / status review',
    category: 'Governance',
    description: 'Review pages filtered by status (check warning notes for Confluence Cloud status behavior).',
    cql: 'type = page AND status = "archived" ORDER BY lastModified DESC',
    builderOptions: {
      type: ['page'],
      status: 'archived',
      orderBy: 'lastModified',
      orderDir: 'DESC',
    },
  },
  {
    id: 'attachments-inventory',
    title: 'Space attachment audit',
    category: 'Inventory',
    description: 'List attachments uploaded in the current space, newest first.',
    cql: 'type = attachment AND space = currentSpace() ORDER BY created DESC',
    builderOptions: {
      space: 'currentSpace()',
      type: ['attachment'],
      orderBy: 'created',
      orderDir: 'DESC',
    },
  },
]);

export const READINESS_ITEMS = Object.freeze([
  {
    id: 'macro-scan',
    title: 'Inventory legacy Connect macros',
    description: 'Check page storage format for ac:name values and list every page using each Connect macro.',
    cqlHint: 'macro = "old-macro-name" ORDER BY title ASC',
  },
  {
    id: 'cql-dependency',
    title: 'Audit CQL & saved-search dependencies',
    description: 'Extract existing CQL queries from Connect search macros and validate them for Confluence Cloud syntax.',
    cqlHint: 'type = page AND space = currentSpace() AND label = "release-notes" ORDER BY lastModified DESC',
  },
  {
    id: 'space-inventory',
    title: 'Map critical spaces & high-traffic pages',
    description: 'Flag executive hubs, onboarding portals, and compliance documentation that rely on embedded search tables.',
    cqlHint: 'type IN (page, blogpost) AND space = currentSpace() ORDER BY lastModified DESC',
  },
  {
    id: 'vendor-status',
    title: 'Check vendor Forge migration status',
    description: 'Review Marketplace listings and your site app management page to verify which apps are still on Connect before Jan 31, 2027.',
    cqlHint: '',
  },
  {
    id: 'security-review',
    title: 'Verify Forge "Runs on Atlassian" & minimal scopes',
    description: 'Confirm replacements execute as the viewing user (respecting page permissions) with no external server egress.',
    cqlHint: '',
  },
  {
    id: 'csv-backup',
    title: 'Export CSV baseline snapshots',
    description: 'Download CSV snapshots of key search tables and macro inventories before modifying production pages.',
    cqlHint: 'space = "ENG" AND type IN (page, blogpost) ORDER BY title ASC',
  },
  {
    id: 'pilot-migration',
    title: 'Run a pilot migration in one space',
    description: 'Rebuild representative tables side-by-side, checking column sorting, pagination, and restricted-page permissions.',
    cqlHint: 'type = page AND space = currentSpace() AND lastModified >= now("-30d") ORDER BY lastModified DESC',
  },
  {
    id: 'cleanup-uninstall',
    title: 'Confirm zero references & uninstall Connect app',
    description: 'Re-run your macro inventory CQL until it returns zero pages, then remove legacy macros and uninstall the old app.',
    cqlHint: 'macro = "old-macro-name" ORDER BY title ASC',
  },
]);

function isValidIsoDate(str) {
  const m = ISO_DATE_RE.exec(str);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return false;
  }
  if (m[4] !== undefined) {
    const hour = Number(m[4]);
    const min = Number(m[5]);
    const sec = m[6] !== undefined ? Number(m[6]) : 0;
    if (hour > 23 || min > 59 || sec > 59) return false;
  }
  return true;
}

function tokenize(input) {
  const tokens = [];
  const errors = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];

    // Skip whitespace
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Quoted string
    if (ch === '"' || ch === "'") {
      const quote = ch;
      const start = i;
      i += 1;
      let rawValue = '';
      let closed = false;
      while (i < len) {
        const c = input[i];
        if (c === '\\') {
          if (i + 1 < len) {
            rawValue += input[i + 1];
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        if (c === quote) {
          closed = true;
          i += 1;
          break;
        }
        rawValue += c;
        i += 1;
      }
      if (!closed) {
        errors.push({
          code: 'UNCLOSED_QUOTE',
          message: `Unclosed ${quote === '"' ? 'double' : 'single'} quote starting at position ${start}.`,
          index: start,
        });
        tokens.push({
          type: 'STRING',
          value: rawValue,
          raw: input.slice(start),
          quote,
          index: start,
          unclosed: true,
        });
      } else {
        tokens.push({
          type: 'STRING',
          value: rawValue,
          raw: input.slice(start, i),
          quote,
          index: start,
          unclosed: false,
        });
      }
      continue;
    }

    // Parentheses and comma
    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(', raw: '(', index: i });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')', raw: ')', index: i });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',', raw: ',', index: i });
      i += 1;
      continue;
    }

    // Two-character operators (and common mistake `==`)
    const two = input.slice(i, i + 2);
    if (two === '!=' || two === '!~' || two === '>=' || two === '<=') {
      tokens.push({ type: 'OP', value: two, raw: two, index: i });
      i += 2;
      continue;
    }
    if (two === '==' || two === '<>') {
      const suggestion = two === '==' ? '=' : '!=';
      errors.push({
        code: 'INVALID_OPERATOR',
        message: `Operator "${two}" is not valid in CQL; use "${suggestion}" instead.`,
        index: i,
      });
      tokens.push({ type: 'OP', value: two, raw: two, index: i, invalid: true });
      i += 2;
      continue;
    }

    // Single-character operators
    if (ch === '=' || ch === '~' || ch === '>' || ch === '<') {
      tokens.push({ type: 'OP', value: ch, raw: ch, index: i });
      i += 1;
      continue;
    }

    if (ch === '!') {
      errors.push({
        code: 'INVALID_OPERATOR',
        message: 'Standalone "!" is not a valid CQL operator. Use "!=", "!~", or "NOT".',
        index: i,
      });
      tokens.push({ type: 'OP', value: '!', raw: '!', index: i, invalid: true });
      i += 1;
      continue;
    }

    // Bare word (identifiers, space keys like MY-TEAM, numbers, ISO dates)
    const start = i;
    while (i < len && !/[\s(),"'=~<>!]/.test(input[i])) {
      i += 1;
    }
    const word = input.slice(start, i);
    tokens.push({
      type: 'WORD',
      value: word,
      raw: word,
      index: start,
    });
  }

  return { tokens, errors };
}

/**
 * Validate a Confluence Cloud CQL query deterministically.
 * @param {string} query
 * @returns {{ valid: boolean, normalized: string, errors: Array<{code: string, message: string, index: number}>, warnings: Array<{code: string, message: string}>, fields: string[], summary: string }}
 */
export function validateCql(query) {
  const input = typeof query === 'string' ? query : '';
  const trimmed = input.trim();

  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      errors: [
        {
          code: 'EMPTY_QUERY',
          message: 'Query is empty. Enter a CQL expression such as: type = page AND space = currentSpace()',
          index: 0,
        },
      ],
      warnings: [],
      fields: [],
      summary: 'Invalid CQL — query is empty.',
    };
  }

  const { tokens, errors: lexErrors } = tokenize(input);
  const errors = [...lexErrors];
  const warnings = [];
  const warningKeys = new Set();
  const lowercaseKeywords = new Set();
  const fieldsUsed = [];
  const fieldsSeen = new Set();
  const normParts = [];

  function addWarning(code, message) {
    const key = `${code}::${message}`;
    if (!warningKeys.has(key)) {
      warningKeys.add(key);
      warnings.push({ code, message });
    }
  }

  function addError(code, message, index) {
    errors.push({ code, message, index: typeof index === 'number' ? index : input.length });
  }

  function recordField(canonical) {
    const lower = canonical.toLowerCase();
    if (!fieldsSeen.has(lower)) {
      fieldsSeen.add(lower);
      fieldsUsed.push(canonical);
    }
  }

  function peek(offset = 0) {
    return tokens[pos + offset] || null;
  }

  function next() {
    const tok = tokens[pos] || null;
    pos += 1;
    return tok;
  }

  function isKeyword(tok, kw) {
    return tok && tok.type === 'WORD' && tok.value.toUpperCase() === kw;
  }

  function trackKeywordCase(tok, kw) {
    if (tok && tok.value !== kw) {
      lowercaseKeywords.add(tok.value);
    }
  }

  let pos = 0;

  function pushNorm(str) {
    normParts.push(str);
  }

  function parseFunctionCall(nameTok) {
    const rawName = nameTok.value;
    const lowerName = rawName.toLowerCase();
    const zeroArgCanon = ZERO_ARG_FUNCTIONS.get(lowerName);
    const dateCanon = DATE_FUNCTIONS.get(lowerName);
    const canonicalName = zeroArgCanon || dateCanon || null;

    if (!canonicalName) {
      addError(
        'UNKNOWN_FUNCTION',
        `Unknown CQL function "${rawName}()". Supported functions include currentUser(), currentSpace(), now(), startOfDay(), startOfWeek(), startOfMonth(), startOfYear().`,
        nameTok.index,
      );
    }

    const open = next(); // consume '('
    const args = [];
    if (peek() && peek().type !== 'RPAREN') {
      while (pos < tokens.length) {
        const argTok = peek();
        if (!argTok || argTok.type === 'RPAREN') break;
        if (argTok.type === 'COMMA') {
          addError('MISSING_VALUE', 'Unexpected comma in function arguments.', argTok.index);
          next();
          continue;
        }
        args.push(next());
        if (peek() && peek().type === 'COMMA') {
          next();
          if (!peek() || peek().type === 'RPAREN') {
            addError('MISSING_VALUE', 'Trailing comma in function arguments.', peek() ? peek().index : input.length);
            break;
          }
        } else {
          break;
        }
      }
    }

    const close = peek();
    if (!close || close.type !== 'RPAREN') {
      addError(
        'UNCLOSED_PAREN',
        `Unclosed parenthesis in function call "${rawName}(".`,
        open ? open.index : nameTok.index,
      );
    } else {
      next(); // consume ')'
    }

    if (zeroArgCanon && args.length > 0) {
      addWarning(
        'UNEXPECTED_FUNCTION_ARGS',
        `Function ${zeroArgCanon}() takes no arguments.`,
      );
    }

    if (dateCanon) {
      if (args.length > 1) {
        addWarning(
          'UNEXPECTED_FUNCTION_ARGS',
          `Function ${dateCanon}() accepts at most one offset argument (e.g. ${dateCanon}("-30d")).`,
        );
      } else if (args.length === 1) {
        const a = args[0];
        const argStr = a.value;
        const validOffset = RELATIVE_OFFSET_RE.test(argStr);
        const validIso = dateCanon === 'now' && isValidIsoDate(argStr);
        if (!validOffset && !validIso) {
          addWarning(
            'INVALID_NOW_FORMAT',
            `Invalid date argument "${argStr}" in ${dateCanon}(). Use a relative offset like "-30d", "-26w", "-1y"${dateCanon === 'now' ? ' or an ISO date like "2026-01-31"' : ''}.`,
          );
        }
      }
    }

    const formattedArgs = args.map((a) => (a.type === 'STRING' ? a.raw : a.value)).join(', ');
    return {
      kind: 'FUNC',
      name: canonicalName || rawName,
      formatted: `${canonicalName || rawName}(${formattedArgs})`,
    };
  }

  function parseValue(fieldLower) {
    const tok = peek();
    if (!tok) {
      addError('MISSING_VALUE', 'Expected a value after operator.', input.length);
      return null;
    }

    if (tok.type === 'RPAREN' || tok.type === 'COMMA') {
      addError('MISSING_VALUE', `Expected a value before "${tok.value}".`, tok.index);
      return null;
    }

    if (tok.type === 'OP') {
      addError('UNEXPECTED_TOKEN', `Unexpected operator "${tok.value}" where a value was expected.`, tok.index);
      next();
      return null;
    }

    if (tok.type === 'WORD' && KEYWORD_SET.has(tok.value.toUpperCase())) {
      const kw = tok.value.toUpperCase();
      if (kw === 'AND' || kw === 'OR' || kw === 'ORDER') {
        addError('MISSING_VALUE', `Expected a value before "${tok.value}".`, tok.index);
        return null;
      }
    }

    // Function call: WORD '('
    if (tok.type === 'WORD' && peek(1) && peek(1).type === 'LPAREN') {
      next();
      const fn = parseFunctionCall(tok);
      return fn.formatted;
    }

    if (tok.type === 'STRING') {
      next();
      if (QUOTED_FUNC_RE.test(tok.value.trim())) {
        addWarning(
          'QUOTED_FUNCTION',
          `Function "${tok.value}" is wrapped in quotes and will be treated as literal text. Remove the quotes to invoke it.`,
        );
      } else if (DATE_FIELDS.has(fieldLower)) {
        if (!isValidIsoDate(tok.value)) {
          if (RELATIVE_OFFSET_LOOSE_RE.test(tok.value)) {
            addWarning(
              'DATE_FORMAT_WARNING',
              `Relative date "${tok.value}" should use now("${tok.value}") in Confluence Cloud CQL.`,
            );
          } else {
            addWarning(
              'DATE_FORMAT_WARNING',
              `Date value "${tok.value}" is not a valid ISO date ("YYYY-MM-DD" or "YYYY-MM-DD HH:mm") or date function like now("-30d").`,
            );
          }
        }
      }
      return tok.raw;
    }

    if (tok.type === 'WORD') {
      next();
      if (fieldLower === 'space' && tok.value.includes('-')) {
        addWarning(
          'UNQUOTED_HYPHEN_SPACE',
          `Space key "${tok.value}" contains a hyphen; wrap it in double quotes (space = "${tok.value}") to avoid Confluence Cloud CQL parsing issues.`,
        );
      } else if (DATE_FIELDS.has(fieldLower)) {
        if (RELATIVE_OFFSET_LOOSE_RE.test(tok.value)) {
          addWarning(
            'DATE_FORMAT_WARNING',
            `Use now("${tok.value}") instead of bare "${tok.value}" for relative dates in Confluence Cloud CQL.`,
          );
        } else if (!isValidIsoDate(tok.value)) {
          addWarning(
            'DATE_FORMAT_WARNING',
            `Unrecognized date value "${tok.value}". Use now("-30d") or a quoted ISO date like "2026-01-31".`,
          );
        }
      }
      return tok.value;
    }

    addError('UNEXPECTED_TOKEN', `Unexpected token "${tok.raw}" where a value was expected.`, tok.index);
    next();
    return null;
  }

  function parseValueList(fieldLower, openTok) {
    const items = [];
    if (peek() && peek().type === 'RPAREN') {
      addError('EMPTY_LIST', 'IN (...) list cannot be empty.', openTok.index);
      next();
      return '()';
    }

    while (pos < tokens.length) {
      const val = parseValue(fieldLower);
      if (val !== null) {
        items.push(val);
      }
      const sep = peek();
      if (!sep) {
        addError('UNCLOSED_PAREN', 'Unclosed parenthesis in IN (...) list.', openTok.index);
        break;
      }
      if (sep.type === 'RPAREN') {
        next();
        break;
      }
      if (sep.type === 'COMMA') {
        next();
        if (!peek()) {
          addError('MISSING_VALUE', 'Trailing comma in IN (...) list.', sep.index);
          break;
        }
        if (peek().type === 'RPAREN') {
          addError('MISSING_VALUE', 'Trailing comma before ")" in IN (...) list.', sep.index);
          next();
          break;
        }
        continue;
      }
      // Missing comma between list items
      if (sep.type === 'STRING' || sep.type === 'WORD') {
        if (isKeyword(sep, 'AND') || isKeyword(sep, 'OR') || isKeyword(sep, 'ORDER')) {
          addError('UNCLOSED_PAREN', 'Unclosed parenthesis in IN (...) list.', openTok.index);
          break;
        }
        addError('EXPECTED_COMMA', `Missing comma before "${sep.raw}" in IN (...) list.`, sep.index);
        continue;
      }
      addError('UNEXPECTED_TOKEN', `Unexpected token "${sep.raw}" in IN (...) list.`, sep.index);
      next();
    }

    return `(${items.join(', ')})`;
  }

  function parseClause() {
    const fieldTok = peek();
    if (!fieldTok) {
      addError('MISSING_OPERAND', 'Expected a CQL field expression.', input.length);
      return;
    }

    if (fieldTok.type !== 'WORD') {
      addError('UNEXPECTED_TOKEN', `Expected a field name, found "${fieldTok.raw}".`, fieldTok.index);
      next();
      return;
    }

    const upperWord = fieldTok.value.toUpperCase();
    if (upperWord === 'ORDER') {
      addError('UNEXPECTED_TOKEN', 'Unexpected ORDER BY without a preceding filter expression.', fieldTok.index);
      return;
    }
    if (LOGICAL_OPS.has(upperWord)) {
      addError('UNEXPECTED_OPERATOR', `Unexpected logical operator "${fieldTok.value}" before a field expression.`, fieldTok.index);
      return;
    }

    next();
    const fieldLower = fieldTok.value.toLowerCase();
    const canonicalField = FIELD_MAP.get(fieldLower) || null;
    if (!canonicalField) {
      addError(
        'UNKNOWN_FIELD',
        `Unknown Confluence Cloud CQL field "${fieldTok.value}".`,
        fieldTok.index,
      );
    } else {
      recordField(canonicalField);
    }

    if (fieldLower === 'status') {
      addWarning(
        'STATUS_FILTER_WARNING',
        'Filtering by "status" behaves specifically in Confluence Cloud CQL (typical values: current, archived, draft, trashed) and results still follow viewer permissions.',
      );
    }

    const opTok = peek();
    if (!opTok) {
      addError('MISSING_OPERATOR', `Expected an operator after field "${fieldTok.value}".`, input.length);
      pushNorm(canonicalField || fieldTok.value);
      return;
    }

    // Check IN / NOT IN
    if (isKeyword(opTok, 'IN')) {
      trackKeywordCase(opTok, 'IN');
      next();
      const open = peek();
      if (!open || open.type !== 'LPAREN') {
        addError('EXPECTED_LIST', 'Operator IN must be followed by a parenthesized list, e.g. type IN (page, blogpost).', opTok.index);
        const fallback = parseValue(fieldLower);
        pushNorm(`${canonicalField || fieldTok.value} IN ${fallback || ''}`.trim());
        return;
      }
      next();
      const listNorm = parseValueList(fieldLower, open);
      pushNorm(`${canonicalField || fieldTok.value} IN ${listNorm}`);
      return;
    }

    if (isKeyword(opTok, 'NOT') && isKeyword(peek(1), 'IN')) {
      trackKeywordCase(opTok, 'NOT');
      trackKeywordCase(peek(1), 'IN');
      next();
      const inTok = next();
      const open = peek();
      if (!open || open.type !== 'LPAREN') {
        addError('EXPECTED_LIST', 'Operator NOT IN must be followed by a parenthesized list, e.g. space NOT IN ("ARCHIVE", "OLD").', inTok.index);
        const fallback = parseValue(fieldLower);
        pushNorm(`${canonicalField || fieldTok.value} NOT IN ${fallback || ''}`.trim());
        return;
      }
      next();
      const listNorm = parseValueList(fieldLower, open);
      pushNorm(`${canonicalField || fieldTok.value} NOT IN ${listNorm}`);
      return;
    }

    if (opTok.type !== 'OP') {
      if (opTok.type === 'WORD' && (opTok.value.toUpperCase() === 'LIKE' || opTok.value.toUpperCase() === 'CONTAINS')) {
        addError('INVALID_OPERATOR', `Operator "${opTok.value}" is not valid in CQL. Use "~" for contains matching.`, opTok.index);
        next();
        const val = parseValue(fieldLower);
        pushNorm(`${canonicalField || fieldTok.value} ${opTok.value} ${val || ''}`.trim());
        return;
      }
      addError('MISSING_OPERATOR', `Expected an operator (=, !=, ~, !~, IN, NOT IN, >, >=, <, <=) after field "${fieldTok.value}", found "${opTok.raw}".`, opTok.index);
      pushNorm(canonicalField || fieldTok.value);
      return;
    }

    next();
    if (!SYMBOL_COMP_OPS.has(opTok.value) && !opTok.invalid) {
      addError('INVALID_OPERATOR', `Invalid operator "${opTok.value}".`, opTok.index);
    }

    if (TEXT_FIELDS.has(fieldLower) && (opTok.value === '=' || opTok.value === '!=')) {
      const suggestion = opTok.value === '=' ? '~' : '!~';
      addWarning(
        'TEXT_EQUALS_WARNING',
        `Confluence Cloud full-text search uses "text ${suggestion}" instead of "text ${opTok.value}" for content matching.`,
      );
    }

    const valNorm = parseValue(fieldLower);
    pushNorm(`${canonicalField || fieldTok.value} ${opTok.value} ${valNorm ?? ''}`.trim());
  }

  function parseTerm(inParens) {
    const tok = peek();
    if (!tok) {
      addError('MISSING_OPERAND', 'Expected a filter clause.', input.length);
      return;
    }

    if (isKeyword(tok, 'NOT')) {
      trackKeywordCase(tok, 'NOT');
      next();
      if (!peek()) {
        addError('MISSING_OPERAND', 'Missing expression after NOT.', tok.index);
        pushNorm('NOT');
        return;
      }
      if (isKeyword(peek(), 'AND') || isKeyword(peek(), 'OR')) {
        addError('CONSECUTIVE_OPERATOR', `Unexpected "${peek().value}" immediately after NOT.`, peek().index);
        return;
      }
      pushNorm('NOT');
      parseTerm(inParens);
      return;
    }

    if (tok.type === 'LPAREN') {
      const open = next();
      if (peek() && peek().type === 'RPAREN') {
        addError('EMPTY_GROUP', 'Empty parentheses "()" are not valid in CQL.', open.index);
        next();
        pushNorm('()');
        return;
      }
      pushNorm('(');
      parseExpr(true);
      const close = peek();
      if (!close || close.type !== 'RPAREN') {
        addError('UNCLOSED_PAREN', `Unclosed opening parenthesis "(" starting at position ${open.index}.`, open.index);
      } else {
        next();
        pushNorm(')');
      }
      return;
    }

    if (tok.type === 'RPAREN') {
      addError('UNEXPECTED_PAREN', 'Unexpected closing parenthesis ")".', tok.index);
      next();
      return;
    }

    if (isKeyword(tok, 'ORDER')) {
      if (inParens) {
        addError('ORDER_BY_IN_PARENS', 'ORDER BY cannot appear inside parentheses.', tok.index);
      } else {
        addError('MISSING_OPERAND', 'Missing filter expression before ORDER BY.', tok.index);
      }
      return;
    }

    parseClause();
  }

  function parseExpr(inParens) {
    parseTerm(inParens);

    while (pos < tokens.length) {
      const tok = peek();
      if (!tok) break;

      if (tok.type === 'RPAREN') {
        if (inParens) break;
        addError('UNEXPECTED_PAREN', 'Unexpected closing parenthesis ")".', tok.index);
        next();
        continue;
      }

      if (isKeyword(tok, 'ORDER')) {
        if (inParens) {
          addError('ORDER_BY_IN_PARENS', 'ORDER BY cannot appear inside parentheses.', tok.index);
        }
        break;
      }

      if (isKeyword(tok, 'AND') || isKeyword(tok, 'OR')) {
        const kw = tok.value.toUpperCase();
        trackKeywordCase(tok, kw);
        next();
        const after = peek();
        if (!after) {
          addError('MISSING_OPERAND', `Missing expression after "${tok.value}".`, tok.index);
          pushNorm(kw);
          break;
        }
        if (after.type === 'RPAREN') {
          addError('MISSING_OPERAND', `Missing expression after "${tok.value}" before ")".`, tok.index);
          pushNorm(kw);
          break;
        }
        if (isKeyword(after, 'AND') || isKeyword(after, 'OR')) {
          addError('CONSECUTIVE_OPERATOR', `Consecutive logical operators "${tok.value} ${after.value}" are not allowed.`, after.index);
          pushNorm(kw);
          continue;
        }
        if (isKeyword(after, 'ORDER')) {
          addError('MISSING_OPERAND', `Missing expression after "${tok.value}" before ORDER BY.`, tok.index);
          pushNorm(kw);
          break;
        }
        pushNorm(kw);
        parseTerm(inParens);
        continue;
      }

      // Unexpected token right after a complete term without AND/OR
      if (tok.type === 'WORD' || tok.type === 'LPAREN' || tok.type === 'STRING') {
        addError(
          'MISSING_LOGICAL_OPERATOR',
          `Missing logical operator (AND / OR) before "${tok.raw}".`,
          tok.index,
        );
        if (tok.type === 'WORD' && !FIELD_MAP.has(tok.value.toLowerCase()) && !isKeyword(tok, 'NOT')) {
          next();
        } else {
          parseTerm(inParens);
        }
        continue;
      }

      addError('UNEXPECTED_TOKEN', `Unexpected token "${tok.raw}".`, tok.index);
      next();
    }
  }

  function parseOrderBy() {
    const orderTok = next();
    trackKeywordCase(orderTok, 'ORDER');
    const byTok = peek();
    if (!byTok || !isKeyword(byTok, 'BY')) {
      addError('INVALID_ORDER_BY', 'Expected "BY" after "ORDER".', orderTok.index);
      return;
    }
    trackKeywordCase(byTok, 'BY');
    next();

    const orderItems = [];
    if (!peek()) {
      addError('MISSING_ORDER_FIELD', 'Expected a field name after ORDER BY.', byTok.index);
      pushNorm('ORDER BY');
      return;
    }

    while (pos < tokens.length) {
      const fTok = peek();
      if (!fTok) break;
      if (fTok.type !== 'WORD' || isKeyword(fTok, 'ASC') || isKeyword(fTok, 'DESC')) {
        addError('MISSING_ORDER_FIELD', `Expected a field name in ORDER BY, found "${fTok.raw}".`, fTok.index);
        next();
        break;
      }
      next();
      const canon = FIELD_MAP.get(fTok.value.toLowerCase()) || null;
      if (!canon) {
        addError('UNKNOWN_FIELD', `Unknown field "${fTok.value}" in ORDER BY.`, fTok.index);
      } else {
        recordField(canon);
      }

      let dir = '';
      if (peek() && (isKeyword(peek(), 'ASC') || isKeyword(peek(), 'DESC'))) {
        const dTok = next();
        dir = dTok.value.toUpperCase();
        trackKeywordCase(dTok, dir);
      }

      orderItems.push(dir ? `${canon || fTok.value} ${dir}` : `${canon || fTok.value}`);

      if (peek() && peek().type === 'COMMA') {
        const comma = next();
        if (!peek()) {
          addError('MISSING_ORDER_FIELD', 'Trailing comma in ORDER BY clause.', comma.index);
          break;
        }
        continue;
      }
      break;
    }

    if (pos < tokens.length) {
      const extra = peek();
      addError('UNEXPECTED_TOKEN', `Unexpected token "${extra.raw}" after ORDER BY clause.`, extra.index);
    }

    pushNorm(`ORDER BY ${orderItems.join(', ')}`);
  }

  // Entry point
  if (tokens.length > 0 && isKeyword(peek(), 'ORDER') && isKeyword(peek(1), 'BY')) {
    addError('MISSING_OPERAND', 'ORDER BY requires at least one filter expression before it.', peek().index);
    parseOrderBy();
  } else {
    parseExpr(false);
    if (pos < tokens.length && isKeyword(peek(), 'ORDER')) {
      parseOrderBy();
    } else if (pos < tokens.length) {
      const extra = peek();
      addError('UNEXPECTED_TOKEN', `Unexpected token "${extra.raw}".`, extra.index);
    }
  }

  if (lowercaseKeywords.size > 0) {
    const list = Array.from(lowercaseKeywords).join(', ');
    addWarning(
      'KEYWORD_CASE',
      `Use uppercase CQL keywords for readability and consistency (found: ${list}).`,
    );
  }

  const valid = errors.length === 0;
  let normalized = trimmed;
  if (valid) {
    normalized = normParts
      .join(' ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .replace(/\s+,/g, ',')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  const errCount = errors.length;
  const warnCount = warnings.length;
  const errWord = errCount === 1 ? 'error' : 'errors';
  const warnWord = warnCount === 1 ? 'warning' : 'warnings';
  const summary = valid
    ? `Valid CQL — ${fieldsUsed.length} ${fieldsUsed.length === 1 ? 'field' : 'fields'}, ${warnCount} ${warnWord}.`
    : `Invalid CQL — ${errCount} ${errWord}, ${warnCount} ${warnWord}.`;

  return {
    valid,
    normalized,
    errors,
    warnings,
    fields: fieldsUsed,
    summary,
  };
}

/**
 * Safely escape a value for inclusion inside a double-quoted CQL string literal.
 * @param {string} value
 * @returns {string}
 */
export function escapeCqlValue(value) {
  return String(value ?? '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .trim();
}

export function formatCqlString(value) {
  return `"${escapeCqlValue(value)}"`;
}

function splitCsvOrArray(input) {
  if (Array.isArray(input)) {
    return input.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

function formatSpaceToken(val) {
  if (val.toLowerCase() === 'currentspace()') return 'currentSpace()';
  return formatCqlString(val);
}

function formatTypeToken(val) {
  const cleaned = val.trim();
  if (/^[a-zA-Z0-9_]+$/.test(cleaned)) return cleaned;
  return formatCqlString(cleaned);
}

/**
 * Deterministically build a Confluence Cloud CQL query from structured options.
 * @param {object} options
 * @returns {string}
 */
export function buildCql(options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const clauses = [];

  // Space
  const spaces = splitCsvOrArray(opts.space);
  if (spaces.length === 1) {
    clauses.push(`space = ${formatSpaceToken(spaces[0])}`);
  } else if (spaces.length > 1) {
    clauses.push(`space IN (${spaces.map(formatSpaceToken).join(', ')})`);
  }

  // Content type(s)
  const types = splitCsvOrArray(opts.type).filter((t) => t.toLowerCase() !== 'all');
  if (types.length === 1) {
    clauses.push(`type = ${formatTypeToken(types[0])}`);
  } else if (types.length > 1) {
    clauses.push(`type IN (${types.map(formatTypeToken).join(', ')})`);
  }

  // Labels
  const labels = splitCsvOrArray(opts.labels);
  const labelMatch = String(opts.labelMatch || 'any').toLowerCase();
  if (labels.length === 1) {
    clauses.push(`label = ${formatCqlString(labels[0])}`);
  } else if (labels.length > 1) {
    if (labelMatch === 'all') {
      for (const lbl of labels) {
        clauses.push(`label = ${formatCqlString(lbl)}`);
      }
    } else {
      clauses.push(`label IN (${labels.map(formatCqlString).join(', ')})`);
    }
  }

  // Title contains
  const titleContains = typeof opts.titleContains === 'string' ? opts.titleContains.trim() : '';
  if (titleContains) {
    clauses.push(`title ~ ${formatCqlString(titleContains)}`);
  }

  // Creator
  const creator = typeof opts.creator === 'string' ? opts.creator.trim() : '';
  if (creator) {
    if (creator.toLowerCase() === 'currentuser()') {
      clauses.push('creator = currentUser()');
    } else {
      clauses.push(`creator = ${formatCqlString(creator)}`);
    }
  }

  // Status
  const status = typeof opts.status === 'string' ? opts.status.trim() : '';
  if (status) {
    clauses.push(`status = ${formatCqlString(status)}`);
  }

  // Macro
  const macro = typeof opts.macro === 'string' ? opts.macro.trim() : '';
  if (macro) {
    clauses.push(`macro = ${formatCqlString(macro)}`);
  }

  // Updated within / older than N days
  if (opts.updatedWithinDays !== '' && opts.updatedWithinDays !== null && opts.updatedWithinDays !== undefined) {
    const days = Math.floor(Number(opts.updatedWithinDays));
    if (Number.isFinite(days) && days > 0) {
      const op = String(opts.updatedMode || 'within').toLowerCase() === 'older' ? '<' : '>=';
      clauses.push(`lastModified ${op} now("-${days}d")`);
    }
  }

  // Optional custom clause
  const customClause = typeof opts.customClause === 'string' ? opts.customClause.trim() : '';
  if (customClause) {
    clauses.push(`(${customClause})`);
  }

  if (clauses.length === 0) {
    return '';
  }

  let query = clauses.join(' AND ');

  const rawOrderBy = typeof opts.orderBy === 'string' ? opts.orderBy.trim() : '';
  if (rawOrderBy) {
    const canonicalOrder = FIELD_MAP.get(rawOrderBy.toLowerCase());
    if (canonicalOrder) {
      const dir = String(opts.orderDir || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      query += ` ORDER BY ${canonicalOrder} ${dir}`;
    }
  }

  return query;
}

/**
 * Evaluate Connect EOL (31 January 2027) migration readiness.
 * Accepts an object map `{ [id]: boolean }`, an array of checked IDs, or a Set of checked IDs.
 * @param {object|string[]|Set<string>} answers
 */
export function evaluateConnectReadiness(answers = {}) {
  const checkedSet = new Set();
  if (answers instanceof Set) {
    for (const id of answers) checkedSet.add(String(id));
  } else if (Array.isArray(answers)) {
    for (const id of answers) checkedSet.add(String(id));
  } else if (answers && typeof answers === 'object') {
    for (const [key, val] of Object.entries(answers)) {
      if (val) checkedSet.add(key);
    }
  }

  const completed = [];
  const remaining = [];
  for (const item of READINESS_ITEMS) {
    if (checkedSet.has(item.id)) {
      completed.push(item);
    } else {
      remaining.push(item);
    }
  }

  const total = READINESS_ITEMS.length;
  const score = completed.length;
  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  let level = 'at-risk';
  let levelLabel = 'At risk — action needed';
  if (score === total) {
    level = 'ready';
    levelLabel = 'Ready for migration';
  } else if (score >= 5) {
    level = 'on-track';
    levelLabel = 'On track';
  } else if (score >= 2) {
    level = 'in-progress';
    levelLabel = 'In progress';
  }

  const lines = [
    '# Confluence Connect EOL (31 January 2027) Readiness Report',
    '',
    `- **Score:** ${score} / ${total} (${percent}%)`,
    `- **Status:** ${levelLabel}`,
    '',
    '## Completed',
  ];

  if (completed.length === 0) {
    lines.push('- _None yet._');
  } else {
    for (const item of completed) {
      lines.push(`- [x] **${item.title}** — ${item.description}`);
    }
  }

  lines.push('', '## Remaining Actions');
  if (remaining.length === 0) {
    lines.push('- _All checklist items completed._');
  } else {
    for (const item of remaining) {
      lines.push(`- [ ] **${item.title}** — ${item.description}`);
      if (item.cqlHint) {
        lines.push(`  - Suggested CQL: \`${item.cqlHint}\``);
      }
    }
  }

  lines.push(
    '',
    '---',
    'Generated 100% locally in your browser via DataDock Labs CQL Tool.',
    'Migration guide: https://datadock-labs.github.io/search-tables/migrate-from-connect.html',
  );

  return {
    score,
    total,
    percent,
    level,
    levelLabel,
    completed,
    remaining,
    markdownReport: lines.join('\n'),
  };
}

if (typeof window !== 'undefined') {
  window.DataDockCqlCore = {
    KNOWN_FIELDS,
    ORDERABLE_FIELDS,
    COMPARISON_OPERATORS,
    PRESETS,
    READINESS_ITEMS,
    escapeCqlValue,
    formatCqlString,
    validateCql,
    buildCql,
    evaluateConnectReadiness,
  };
}
