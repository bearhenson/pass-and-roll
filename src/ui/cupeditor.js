// Decorate a cup: pick its color, and add, drag, resize and turn its stickers. Opened from the
// home screen (tap a player's cup) or from the Menu during a game. Brought over from Liar's Dice.
//
// The app owns the cups. This only draws the sheet and says what the player changed.

import { CUPS, cupHTML, paintCup } from './cups.js';
import { toDrawing } from './cupshape.js';
import {
  MAX_STICKERS, SIZE, TURN, cleanSticker, stickerAt, stickerRing, placeSticker,
  firstEmoji, emojiPicture, picturePicture, filePicture,
} from './stickers.js';

const NOT_EMOJI = 'Pick an emoji or a sticker from the emoji keyboard.';
const help = () => (matchMedia('(pointer: coarse)').matches
  ? 'Tap the box and open the emoji keyboard. Your own stickers are there too. You can also paste one.'
  : /Mac/.test(navigator.platform)
    ? 'Click the box and press Control-Command-Space to pick an emoji. You can also paste or drop a picture.'
    : 'Click the box and pick an emoji (Windows key and period). You can also paste or drop a picture.');

export class CupEditor {
  /**
   * layer: where the sheet is drawn. cup(): the cup being decorated, or null when closed.
   * change(cup): keep this cup; false if the device has no room. redraw(): draw the sheet again.
   * tap(): the tap sound.
   */
  constructor({ layer, cup, change, redraw, tap }) {
    Object.assign(this, { layer, cup, change, redraw, tap });
    this.reset();
    this.adding = false;
    // Photos come from the device's own picker. It lives outside the sheet so a redraw can't lose the answer.
    this.photo = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true });
    document.body.append(this.photo);
    this.photo.addEventListener('change', () => { if (this.photo.files[0]) this.add(filePicture(this.photo.files[0])); });
    this.listenForDrags();
    this.listenForPastes(document);
  }

  reset() { this.picked = null; this.note = ''; this.moving = null; }

  // tabs: the row of players to switch between, or ''.
  html(name, tabs) {
    const cup = this.cup();
    const s = cup.list[this.picked];
    const full = cup.list.length >= MAX_STICKERS;
    return `
    <div class="scrim" data-action="closeoverlay"></div>
    <div class="sheet cup-sheet" role="dialog" aria-label="Decorate ${name}'s cup">
      <div class="grabber"></div>
      <div class="sheet-heading"><h2>${name}'s cup</h2><button class="sheet-close" data-action="closeoverlay" aria-label="Close">✕</button></div>
      <div class="sheet-body cup-body">
        <div>
          ${tabs}
          <div class="cup-stage${cup.list.length ? ' has' : ''}">${cupHTML(cup, 600)}</div>
          <p class="cup-note" role="status">${this.note || (full ? `That's all ${MAX_STICKERS}. Remove one to add another.` : cup.list.length ? 'Drag a sticker to move it.' : '')}</p>
        </div>
        <div>
          ${cup.list.length ? `<div class="sticker-tools" role="group" aria-label="Change the picked sticker">
            <button data-action="stickersmaller" ${s && s.size > SIZE.min ? '' : 'disabled'}>Smaller</button>
            <button data-action="stickerbigger" ${s && s.size < SIZE.max ? '' : 'disabled'}>Bigger</button>
            <button data-action="stickerturn" ${s ? '' : 'disabled'}>Turn</button>
            <button class="remove" data-action="stickerremove" ${s ? '' : 'disabled'}>Remove</button>
          </div>` : ''}
          ${full ? '' : `<div class="sticker-add">
            <span class="emoji-slot"></span>
            <button class="photo-btn" data-action="stickerphoto">🖼️ Photo</button>
          </div>`}
          <div class="swatches" role="radiogroup" aria-label="Cup color">${Object.entries(CUPS).map(([c, { name: label }]) => `
            <button role="radio" aria-checked="${cup.color === c}" aria-label="${label}" data-action="cupcolor" data-v="${c}">${cupSwatch(c)}</button>`).join('')}
          </div>
          ${full ? '' : `<p class="cup-help">${help()}</p>`}
        </div>
      </div>
      <div class="sheet-footer"><button class="cta" data-action="closeoverlay">Done</button></div>
    </div>`;
  }

  // Once the sheet is on the page: paint the stickers, make them draggable, and add the emoji box.
  mount() {
    const cup = this.cup();
    const stage = this.layer.querySelector('.cup-stage');
    paintCup(stage, cup.list);
    stage.querySelector('svg').insertAdjacentHTML('beforeend', cup.list.map((s, i) => `
      <g data-sticker="${i}" tabindex="0" role="button" aria-pressed="${this.picked === i}" aria-label="Sticker ${i + 1}. Drag, or use the arrow keys to move it."><path class="hit" d="${ringPath(s)}"/></g>`).join(''));
    this.mountEmojiBox();
  }

  // ---------- changes ----------
  color(color) { this.note = ''; this.keep({ ...this.cup(), color }); }

  keep(cup) {
    const ok = this.change(cup);
    if (!ok) this.note = "There's no room to save that on this device.";
    this.redraw();
    return ok;
  }

  edit(change) {
    const cup = this.cup();
    const s = cup.list[this.picked];
    if (!s) return;
    this.note = '';
    this.keep({ ...cup, list: cup.list.map((o) => (o === s ? cleanSticker({ ...o, ...change(o) }) : o)) });
  }

  smaller() { this.edit((s) => ({ size: s.size - SIZE.step })); }
  bigger() { this.edit((s) => ({ size: s.size + SIZE.step })); }
  turn() { this.edit((s) => ({ turn: s.turn + TURN })); }

  remove() {
    const cup = this.cup(); const i = this.picked;
    if (!cup.list[i]) return;
    this.reset();
    this.keep({ ...cup, list: cup.list.filter((_, k) => k !== i) });
  }

  pickPhoto() { this.photo.value = ''; this.photo.click(); }

  // making: a picture on its way (see stickers.js).
  async add(making) {
    const before = this.cup();
    if (this.adding || !before) return;
    this.adding = true;
    let src = null;
    try { src = await making; } catch { /* the note below says sorry */ }
    this.adding = false;
    const cup = this.cup();
    // Closed, or switched to another player, while the picture loaded.
    if (!cup || cup.list !== before.list) return;
    const n = cup.list.length;
    // Each new one lands a little off the last, so it never hides it.
    const s = n < MAX_STICKERS ? cleanSticker({ src, x: [0, -0.4, 0.4, -0.35, 0.35][n], y: [0.52, 0.4, 0.4, 0.72, 0.72][n], size: n ? SIZE.start - 20 : SIZE.start }) : null;
    if (!s) { this.note = "That picture couldn't be used. Try another one."; this.redraw(); return; }
    const picked = this.picked;
    this.picked = n; this.note = '';
    if (this.change({ ...cup, list: [...cup.list, s] })) this.tap();
    else { this.picked = picked; this.note = "There's no room to save that on this device."; }
    this.redraw();
    this.layer.querySelector('.cup-stage')?.scrollIntoView({ block: 'nearest' });
  }

  // Only the words change, so the keyboard stays up.
  say(text) {
    this.note = text;
    const el = this.layer.querySelector('.cup-note');
    if (el) el.textContent = text;
  }

  // ---------- the emoji box ----------
  // It lives in its own little frame, like the name boxes, so shaking an iPhone to roll never
  // brings up "Undo Typing". The keyboard puts an emoji in as text and a sticker as a picture.
  // Safari doesn't always send an input event for a sticker, so watch the box itself.
  mountEmojiBox() {
    const slot = this.layer.querySelector('.emoji-slot');
    if (!slot) return;
    const frame = document.createElement('iframe');
    frame.className = 'emoji-frame';
    frame.title = 'Add an emoji or sticker';
    const font = getComputedStyle(document.body).fontFamily.replace(/"/g, "'");
    frame.srcdoc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>
      html,body{margin:0;background:transparent;overflow:hidden}
      div{box-sizing:border-box;height:54px;display:grid;place-items:center;overflow:hidden;white-space:nowrap;cursor:text;
        font-family:${font};font-size:16px;font-weight:800;color:#26223f;background:#fff;border-radius:14px;border:2px dashed #e3a514}
      div:empty::before{content:'😀 Emoji or sticker';pointer-events:none}
      div:focus{outline:none;border-style:solid}
      img{max-height:40px}
    </style></head><body><div contenteditable="true" role="textbox" aria-label="Add an emoji or sticker from the keyboard" autocorrect="off" spellcheck="false"></div></body></html>`;
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      const box = doc?.querySelector('div');
      if (!box) return;
      let composing = false;
      const take = () => {
        if (composing || !box.childNodes.length) return;
        // The plain picture inside, which any browser can draw; only ones already on this device.
        const src = box.querySelector('img')?.getAttribute('src') ?? '';
        const typed = box.textContent.trim();
        const emoji = firstEmoji(typed);
        const making = /^(blob:|data:image\/)/.test(src) ? picturePicture(src) : emoji ? Promise.resolve(emojiPicture(emoji)) : null;
        box.textContent = '';
        if (making) { box.blur(); this.add(making); } else if (src || typed) this.say(NOT_EMOJI);
      };
      new frame.contentWindow.MutationObserver(take).observe(box, { childList: true, characterData: true, subtree: true });
      box.addEventListener('compositionstart', () => { composing = true; });
      box.addEventListener('compositionend', () => { composing = false; take(); });
      this.listenForPastes(doc);
    });
    slot.replaceWith(frame);
  }

  // Pasting or dropping a picture or an emoji. Nothing is ever fetched from the web.
  listenForPastes(doc) {
    const take = (e, data) => {
      if (!this.cup()) return;
      e.preventDefault();
      const file = [...(data?.files ?? [])].find((f) => f.type.startsWith('image/'));
      const emoji = firstEmoji(data?.getData('text/plain') ?? '');
      if (this.cup().list.length >= MAX_STICKERS) return;
      if (file) this.add(filePicture(file));
      else if (emoji) this.add(Promise.resolve(emojiPicture(emoji)));
      else this.say('Only an emoji or a picture can go on a cup.');
    };
    doc.addEventListener('paste', (e) => take(e, e.clipboardData));
    doc.addEventListener('dragover', (e) => { if (this.cup()) e.preventDefault(); });
    doc.addEventListener('drop', (e) => take(e, e.dataTransfer));
  }

  // ---------- dragging ----------
  listenForDrags() {
    const point = (e) => new DOMPoint(e.clientX, e.clientY)
      .matrixTransform(this.layer.querySelector('.cup-stage svg').getScreenCTM().inverse());
    const sticker = (e) => e.target.closest?.('.cup-stage [data-sticker]');
    const moved = () => {
      const { i, s } = this.moving;
      return { ...this.cup(), list: this.cup().list.map((o, k) => (k === i ? s : o)) };
    };

    this.layer.addEventListener('pointerdown', (e) => {
      const el = sticker(e);
      if (!el || this.moving || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      const i = Number(el.dataset.sticker);
      // Mark it without redrawing: replacing what's under your finger would end the drag.
      this.picked = i; this.note = '';
      this.layer.querySelectorAll('.cup-stage [data-sticker]').forEach((g, k) => g.setAttribute('aria-pressed', k === i));
      const at = point(e); const s = this.cup().list[i];
      const on = placeSticker(s); const mid = toDrawing(on.d, on.a);
      this.moving = { id: e.pointerId, i, s, dx: mid.x - at.x, dy: mid.y - at.y };
      this.tap();
    });
    document.addEventListener('pointermove', (e) => {
      const m = this.moving;
      if (m?.id !== e.pointerId || !this.cup()) return;
      const at = point(e);
      m.s = { ...m.s, ...stickerAt(at.x + m.dx, at.y + m.dy) };
      // At most one repaint a frame, however fast the moves come in.
      m.frame ??= requestAnimationFrame(() => {
        m.frame = null;
        if (this.moving !== m || !this.cup()) return;
        this.layer.querySelector(`.cup-stage [data-sticker="${m.i}"] .hit`)?.setAttribute('d', ringPath(m.s));
        paintCup(this.layer.querySelector('.cup-stage'), moved().list, 280);
      });
    });
    for (const type of ['pointerup', 'pointercancel']) {
      document.addEventListener(type, (e) => {
        if (this.moving?.id !== e.pointerId) return;
        const cup = type === 'pointerup' && this.cup() ? moved() : null;
        this.moving = null;
        if (cup) this.keep(cup); else this.redraw();
      });
    }

    // Without dragging: Tab to a sticker, move it with the arrow keys, Delete takes it off.
    this.layer.addEventListener('keydown', (e) => {
      const el = sticker(e);
      if (!el) return;
      const step = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key];
      const drop = e.key === 'Delete' || e.key === 'Backspace';
      if (!step && !drop && e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      this.picked = Number(el.dataset.sticker);
      if (step) this.edit((s) => ({ x: s.x + step[0], y: s.y + step[1] }));
      else if (drop) this.remove();
      else this.redraw();
    });
  }
}

const cupSwatch = (color) => cupHTML({ color, list: [] });
// The dashed ring around a sticker, which is also where you can grab it.
const ringPath = (s) => `M${stickerRing(s, Math.max(24, s.size / 2 + 3)).map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')} Z`;
