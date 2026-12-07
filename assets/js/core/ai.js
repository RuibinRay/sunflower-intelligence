// ai.js — the one place this site talks to a language model. Used only by Learn › Model assistant.
// The visitor supplies their own Anthropic API key; requests go from their browser straight to api.anthropic.com
// (Anthropic allows this when the request carries the anthropic-dangerous-direct-browser-access header). Nothing
// passes through a Sunflower Intelligence server, because there isn't one. The key is kept in sessionStorage (gone
// when the tab closes) unless the visitor ticks "remember", which moves it to localStorage on this device.
//
// Plain fetch, not the Anthropic SDK: the site has no build step and vendors every dependency, and the calls here
// are three streaming Messages requests. If the site ever gets a bundler, switch to @anthropic-ai/sdk.
//
// To put a proxy in front instead (so visitors need no key), add <meta name="si-ai-endpoint" content="https://…">
// to the page: requests then go there without a key and the proxy adds its own.

export const MODEL = 'claude-fable-5-2';
export const MODEL_NAME = 'Claude Fable 5.2';
export const PRICE = { input: 8, output: 40 };   // US$ per million tokens (Anthropic list price, November 2026)
const API_VERSION = '2026-10-21';
const BETAS = 'server-side-fallback-2026-07-01';
const KEY = 'si:ai:key';

const proxy = () => (typeof document !== 'undefined' ? document.querySelector('meta[name="si-ai-endpoint"]')?.content : '') || '';
export const usesProxy = () => !!proxy();
const endpoint = () => proxy() || 'https://api.anthropic.com/v1/messages';

export const key = {
  get() { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || ''; } catch { return ''; } },
  remembered() { try { return !!localStorage.getItem(KEY); } catch { return false; } },
  set(value, remember) {
    this.clear();
    try { (remember ? localStorage : sessionStorage).setItem(KEY, value.trim()); } catch { /* storage blocked: the key lives for this call only */ }
  },
  clear() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch { /* nothing stored */ } },
  looksValid: (v) => /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(String(v).trim()),
};

export class AiError extends Error {
  constructor(message, { status = 0, type = '' } = {}) { super(message); this.name = 'AiError'; this.status = status; this.type = type; }
}

const FRIENDLY = {
  401: 'Anthropic rejected the API key. Check that it was copied whole and is still active.',
  403: 'This API key is not allowed to use the model. Check the key’s workspace and permissions in the Claude Console.',
  413: 'The files are too large for one request (the limit is 32 MB). Use a smaller file or fewer files.',
  429: 'Rate limit or spending limit reached on this API key. Wait a minute, or check the limits in the Claude Console.',
  529: 'Anthropic’s API is overloaded right now. Try again in a minute.',
};

/** Rough token count for an estimate shown before sending: about 3.5 characters per token of English text and
 *  numbers, and about 2,000 tokens per PDF page (text plus the page image). */
export const estimateTokens = ({ chars = 0, pdfBytes = 0 }) => Math.round(chars / 3.5 + (pdfBytes / 45000) * 2000);
export const estimateCost = (inputTokens, outputTokens = 4000) => (inputTokens * PRICE.input + outputTokens * PRICE.output) / 1e6;

/** What to send back as the assistant turn on the next request. Blocks go back unchanged; after a fallback in the
 *  middle of a reply, the first model's thinking blocks (those before the last fallback block) are left out, as the
 *  API requires. */
export function echoContent(blocks) {
  const last = blocks.map((b) => b.type).lastIndexOf('fallback');
  return blocks.filter((b, i) => !(i < last && (b.type === 'thinking' || b.type === 'redacted_thinking' || b.type === 'tool_use')));
}

/** One streaming Messages request.
 *  @param {object} o
 *  @param {string} o.system            system prompt
 *  @param {Array}  o.messages          Messages API messages
 *  @param {object} [o.schema]          JSON schema: the reply is then one JSON document, returned parsed as .json
 *  @param {string} [o.effort]          low | medium | high
 *  @param {number} [o.maxTokens]
 *  @param {boolean} [o.cache]          cache the prompt prefix (for a chat that resends a long document)
 *  @param {(text: string) => void} [o.onText]      called with the whole reply text so far
 *  @param {(note: string) => void} [o.onThinking]  called with the model's reasoning summary so far
 *  @param {AbortSignal} [o.signal]
 */
export async function ask({ system, messages, schema, effort = 'medium', maxTokens = 32000, cache = false, onText, onThinking, signal }) {
  const k = key.get();
  if (!usesProxy() && !k) throw new AiError('Add your Anthropic API key first.', { type: 'no_key' });
  const body = {
    model: MODEL,
    max_tokens: maxTokens,
    stream: true,
    system,
    messages,
    thinking: { type: 'adaptive', display: 'summarized' },
    output_config: { effort, ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
    fallbacks: 'default',   // if a safety classifier declines, Anthropic reruns the request on another model
    ...(cache ? { cache_control: { type: 'ephemeral' } } : {}),
  };
  const headers = { 'content-type': 'application/json', 'anthropic-version': API_VERSION, 'anthropic-beta': BETAS };
  if (!usesProxy()) { headers['x-api-key'] = k; headers['anthropic-dangerous-direct-browser-access'] = 'true'; }

  let res;
  try {
    res = await fetch(endpoint(), { method: 'POST', headers, body: JSON.stringify(body), signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw new AiError('Stopped.', { type: 'aborted' });
    throw new AiError('Could not reach Anthropic’s API. Check your connection, and that a browser extension or network filter is not blocking api.anthropic.com.', { type: 'network' });
  }
  if (!res.ok) {
    let detail = '', type = '';
    try { const j = await res.json(); detail = j?.error?.message || ''; type = j?.error?.type || ''; } catch { /* no JSON body */ }
    throw new AiError(FRIENDLY[res.status] || `Anthropic’s API returned an error (${res.status}). ${detail}`.trim(), { status: res.status, type });
  }

  const blocks = [];
  const out = { text: '', json: null, blocks, model: MODEL, stopReason: '', usage: {}, fellBack: false };
  const reader = res.body.getReader();
  const td = new TextDecoder();
  let buf = '';
  const handle = (ev) => {
    if (ev.type === 'message_start') { out.model = ev.message?.model || out.model; Object.assign(out.usage, ev.message?.usage || {}); }
    else if (ev.type === 'content_block_start') { blocks[ev.index] = { ...ev.content_block }; if (ev.content_block?.type === 'fallback') out.fellBack = true; }
    else if (ev.type === 'content_block_delta') {
      const b = blocks[ev.index], d = ev.delta || {};
      if (!b) return;
      if (d.type === 'text_delta') { b.text = (b.text || '') + d.text; out.text = blocks.filter((x) => x?.type === 'text').map((x) => x.text).join(''); onText?.(out.text); }
      else if (d.type === 'thinking_delta') { b.thinking = (b.thinking || '') + d.thinking; onThinking?.(b.thinking); }
      else if (d.type === 'signature_delta') b.signature = (b.signature || '') + d.signature;
    } else if (ev.type === 'message_delta') { out.stopReason = ev.delta?.stop_reason || out.stopReason; Object.assign(out.usage, ev.usage || {}); }
    else if (ev.type === 'error') throw new AiError(ev.error?.type === 'overloaded_error' ? FRIENDLY[529] : `Anthropic’s API stopped the reply: ${ev.error?.message || 'unknown error'}`, { type: ev.error?.type || 'stream' });
  };
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += td.decode(value, { stream: true });
      let cut;
      while ((cut = buf.search(/\r?\n\r?\n/)) >= 0) {
        const frame = buf.slice(0, cut);
        buf = buf.slice(cut).replace(/^\r?\n\r?\n/, '');
        const data = frame.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('');
        if (data) handle(JSON.parse(data));
      }
    }
  } catch (e) {
    if (e instanceof AiError) throw e;
    if (e?.name === 'AbortError') throw new AiError('Stopped.', { type: 'aborted' });
    throw new AiError('The connection dropped before the reply finished. Try again.', { type: 'network' });
  }
  out.blocks = blocks.filter(Boolean);
  if (out.stopReason === 'refusal') throw new AiError('The model declined this request. If the files are ordinary company filings or coursework, try again; otherwise remove anything unrelated.', { type: 'refusal' });
  if (out.stopReason === 'max_tokens') throw new AiError('The reply was cut off because it reached the length limit. Try again with fewer or shorter files.', { type: 'max_tokens' });
  if (schema) {
    try { out.json = JSON.parse(out.text); } catch { throw new AiError('The reply was not in the expected format. Try again.', { type: 'format' }); }
  }
  return out;
}

/** The cost of one finished request, from the usage the API reported. Cache reads are billed at a fraction of the
 *  input price and cache writes at a premium; this uses Anthropic's published ratios (0.025× read, 1.25× write). */
export function costOf(usage = {}) {
  const inTok = usage.input_tokens || 0, outTok = usage.output_tokens || 0, rd = usage.cache_read_input_tokens || 0, wr = usage.cache_creation_input_tokens || 0;
  return { input: inTok + rd + wr, output: outTok, usd: (inTok * PRICE.input + rd * PRICE.input * 0.025 + wr * PRICE.input * 1.25 + outTok * PRICE.output) / 1e6 };
}
