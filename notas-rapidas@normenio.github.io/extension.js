// SPDX-License-Identifier: GPL-2.0-or-later
// Notas Rápidas — indicador da barra superior do GNOME Shell 46.

import GObject from 'gi://GObject';
import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Pango from 'gi://Pango';

import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

import {COLORS, joinNotes, addNote, removeNote, moveNote} from './notas.js';
import {NotebookIcon} from './icone.js';
import {setLanguage, tr} from './i18n.js';

const COPIED_MS = 1200;     // tempo do ✓ depois de copiar
const EDGE = 30;            // distância da borda em que arrastar rola a lista

const NotesIndicator = GObject.registerClass(
class NotesIndicator extends PanelMenu.Button {
    constructor(extension) {
        super(0.5, tr('title'));
        this._settings = extension.getSettings();
        this._timers = new Set();
        this._rows = [];
        this._hint = '';
        this._extension = extension;

        this._icon = new NotebookIcon({y_align: Clutter.ActorAlign.CENTER});
        this.add_child(this._icon);

        this._buildMenu();
        this._settings.connectObject(
            'changed::notes', () => this._render(),
            'changed::colors', () => this._render(),
            this);
        this._render();
    }

    get _notes() {
        return joinNotes(this._settings.get_strv('notes'), this._settings.get_value('colors').deepUnpack());
    }

    set _notes(notes) {
        this._settings.set_value('colors', new GLib.Variant('ai', notes.map(n => n.color)));
        this._settings.set_strv('notes', notes.map(n => n.text));
    }

    _buildMenu() {
        const section = new PopupMenu.PopupMenuSection();
        const box = new St.BoxLayout({style_class: 'notas-menu', vertical: true});
        section.actor.add_child(box);
        this.menu.addMenuItem(section);

        const header = new St.BoxLayout({style_class: 'notas-header'});
        this._logo = new NotebookIcon({style_class: 'notas-logo', y_align: Clutter.ActorAlign.CENTER});
        header.add_child(this._logo);
        const titles = new St.BoxLayout({vertical: true, x_expand: true, y_align: Clutter.ActorAlign.CENTER});
        titles.add_child(new St.Label({style_class: 'notas-title', text: tr('title')}));
        this._info = new St.Label({style_class: 'notas-dim'});
        titles.add_child(this._info);
        header.add_child(titles);
        this._add = this._makeButton('list-add-symbolic', tr('add'), 'notas-action');
        this._add.connectObject('clicked', () => this._showEntry(!this._writing.visible), this);
        header.add_child(this._add);
        const settings = this._makeButton('emblem-system-symbolic', tr('settings'), 'notas-action');
        settings.connectObject('clicked', () => {
            this.menu.close();
            this._extension.openPreferences();
        }, this);
        header.add_child(settings);
        box.add_child(header);

        this._list = new St.BoxLayout({style_class: 'notas-list', vertical: true, x_expand: true});
        this._list._delegate = {
            handleDragOver: (source, _actor, _x, y) => this._dragOver(source, y),
            acceptDrop: source => this._drop(source),
        };
        this._scroll = new St.ScrollView({
            style_class: 'notas-scroll',
            hscrollbar_policy: St.PolicyType.NEVER,
            overlay_scrollbars: true,
            child: this._list,
        });
        // Depois de criar uma nota, a lista rola até ela.
        this._scrollId = this._scroll.vadjustment.connect('changed', adjustment => {
            if (this._scrollToEnd && adjustment.upper > adjustment.page_size)
                adjustment.value = adjustment.upper - adjustment.page_size;
        });
        box.add_child(this._scroll);

        this._entry = new St.Entry({
            style_class: 'notas-entry',
            hint_text: tr('newNote'),
            can_focus: true,
            x_expand: true,
        });
        // Enter cria a nota; Shift+Enter quebra a linha.
        const input = this._entry.clutter_text;
        input.set({single_line_mode: false, activatable: true, line_wrap: true, line_wrap_mode: Pango.WrapMode.WORD_CHAR});
        input.connectObject('activate', () => this._saveNote(), this);

        const save = this._save = this._makeButton('object-select-symbolic', tr('save'), 'notas-action');
        save.connectObject('clicked', () => this._saveNote(), this);
        // Sem texto não há o que salvar: o botão fica apagado.
        const sync = () => {
            const ready = input.text.trim() !== '';
            save.reactive = save.can_focus = ready;
            save.opacity = ready ? 255 : 90;
        };
        input.connectObject('text-changed', sync, this);
        sync();

        const writing = this._writing = new St.BoxLayout({style_class: 'notas-writing', visible: false});
        writing.add_child(this._entry);
        writing.add_child(save);
        box.add_child(writing);

        this._menuId = this.menu.connect('open-state-changed', (_menu, open) => {
            this._scrollToEnd = false;
            // Abre só com a lista, a não ser que haja um texto ainda não gravado.
            if (open)
                this._writing.visible = this._entry.text.trim() !== '';
        });
    }

    _showEntry(visible) {
        this._writing.visible = visible;
        (visible ? this._entry : this._add).grab_key_focus();
    }

    _saveNote() {
        const text = this._entry.text;
        if (!text.trim())
            return;
        const notes = addNote(this._notes, text);
        this._entry.text = '';
        this._showEntry(false);
        this._scrollToEnd = true;
        this._notes = notes;
    }

    _makeButton(icon_name, title, style_class) {
        const button = new St.Button({
            style_class, accessible_name: title, can_focus: true, track_hover: true,
            y_align: Clutter.ActorAlign.CENTER,
            child: new St.Icon({icon_name, icon_size: 16}),
        });
        // Com o mouse ou o foco no botão, o nome da ação ocupa o lugar da quantidade.
        const sync = () => {
            if (button.hover || button.has_key_focus())
                this._hint = title;
            else if (this._hint === title)
                this._hint = '';
            this._renderInfo();
        };
        button.connectObject('notify::hover', sync, 'key-focus-in', sync, 'key-focus-out', sync, this);
        return button;
    }

    _renderInfo() {
        const n = this._rows.length;
        this._info.text = this._hint || (n === 0 ? tr('empty') : n === 1 ? tr('countOne') : tr('countMany', {n}));
    }

    _later(ms, callback) {
        const id = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
            this._timers.delete(id);
            callback();
            return GLib.SOURCE_REMOVE;
        });
        this._timers.add(id);
    }

    _clearRows() {
        this._rows.forEach(row => row.draggable.disconnectObject(this));
        this._rows = [];
        this._list.destroy_all_children();
    }

    _render() {
        const notes = this._notes;
        this._marker = null;
        this._clearRows();
        this._rows = notes.map((note, index) => this._makeRow(note, index));
        this._rows.forEach(row => this._list.add_child(row));
        this._icon.total = this._logo.total = notes.length;
        this._scroll.visible = notes.length > 0;
        this._hint = '';
        this._renderInfo();
    }

    _makeText(note, props) {
        const label = new St.Label({style_class: 'notas-text', text: note, y_align: Clutter.ActorAlign.CENTER, ...props});
        label.clutter_text.set({line_wrap: true, line_wrap_mode: Pango.WrapMode.WORD_CHAR, ellipsize: Pango.EllipsizeMode.NONE});
        return label;
    }

    _makeBar(color) {
        return new St.Widget({style_class: 'notas-bar', style: `background-color: ${COLORS[color]};`});
    }

    _makeRow({text, color}, index) {
        const row = new St.BoxLayout({style_class: 'notas-row', reactive: true, track_hover: true, x_expand: true});
        row.add_child(this._makeBar(color));
        const label = this._makeText(text, {x_expand: true});
        row.add_child(label);

        const button = (icon_name, name, style = '') => {
            const b = this._makeButton(icon_name, name, `notas-button ${style}`);
            row.add_child(b);
            return b;
        };

        const copy = button('edit-copy-symbolic', tr('copy'));
        copy.connectObject('clicked', () => this._copy(row, copy, text), this);

        button('user-trash-symbolic', tr('remove'), 'notas-remove').connectObject('clicked', () => {
            this._scrollToEnd = false;
            this._notes = removeNote(this._notes, index);
            this.menu.actor.grab_key_focus();
        }, this);

        row.handle = button('list-drag-handle-symbolic', tr('move'));
        row.handle.connectObject('key-press-event', (_actor, event) => this._moveByKey(index, event.get_key_symbol()), this);
        row.handle._delegate = {
            noteIndex: index,
            // Tamanho pela alocação: row.width muda enquanto o menu se reorganiza.
            getDragActor: () => {
                const [width, height] = row.allocation.get_size();
                const card = new St.BoxLayout({style_class: 'notas-row notas-drag', width, height});
                card.add_child(this._makeBar(color));
                card.add_child(this._makeText(text, {width: label.allocation.get_width()}));
                return card;
            },
            getDragActorSource: () => row,
        };
        const draggable = row.draggable = DND.makeDraggable(row.handle, {dragActorOpacity: 235});
        draggable.connectObject('drag-begin', () => {
            this._scrollToEnd = false;
            this._slot = null;
            row.opacity = 80;
        }, this);
        // A lista só é refeita aqui: antes disso o arrasto ainda usa a linha.
        draggable.connectObject('drag-end', () => {
            row.opacity = 255;
            this._setMarker(null);
            if (this._slot !== null)
                this._notes = moveNote(this._notes, index, this._slot);
            this._slot = null;
        }, this);
        return row;
    }

    _copy(row, button, note) {
        St.Clipboard.get_default().set_text(St.ClipboardType.CLIPBOARD, note);
        button.child.icon_name = 'object-select-symbolic';
        button.add_style_class_name('notas-copied');
        this._hint = tr('copied');
        this._renderInfo();
        this._later(COPIED_MS, () => {
            // A linha pode ter sido refeita enquanto isso.
            if (!this._rows.includes(row))
                return;
            button.child.icon_name = 'edit-copy-symbolic';
            button.remove_style_class_name('notas-copied');
            if (this._hint === tr('copied'))
                this._hint = button.hover ? tr('copy') : '';
            this._renderInfo();
        });
    }

    // Com o foco na alça, as setas para cima e para baixo movem a nota.
    _moveByKey(index, key) {
        const step = {[Clutter.KEY_Up]: -1, [Clutter.KEY_Down]: 1}[key];
        if (!step)
            return Clutter.EVENT_PROPAGATE;
        const target = index + step;
        if (target >= 0 && target < this._rows.length) {
            this._scrollToEnd = false;
            this._notes = moveNote(this._notes, index, step > 0 ? target + 1 : target);
            this._rows[target].handle.grab_key_focus();
        }
        return Clutter.EVENT_STOP;
    }

    _slotAt(y) {
        return this._rows.filter(({allocation: a}) => (a.y1 + a.y2) / 2 < y).length;
    }

    _dragOver(source, y) {
        if (source?.noteIndex === undefined)
            return DND.DragMotionResult.CONTINUE;
        this._setMarker(this._slotAt(y));

        const adjustment = this._scroll.vadjustment;
        const visibleY = y - adjustment.value;
        if (visibleY < EDGE)
            adjustment.value -= EDGE / 2;
        else if (visibleY > adjustment.page_size - EDGE)
            adjustment.value += EDGE / 2;
        return DND.DragMotionResult.MOVE_DROP;
    }

    _drop(source) {
        if (source?.noteIndex === undefined || !this._marker)
            return false;
        this._slot = this._marker.slot;
        return true;
    }

    // Linha que mostra onde a nota vai cair.
    _setMarker(slot) {
        if (slot === (this._marker?.slot ?? null))
            return;
        this._marker?.destroy();
        this._marker = null;
        if (slot === null)
            return;
        this._marker = new St.Widget({style_class: 'notas-drop', x_expand: true});
        this._marker.slot = slot;
        this._list.insert_child_at_index(this._marker, slot);
    }

    destroy() {
        this._settings.disconnectObject(this);
        this._scroll.vadjustment.disconnect(this._scrollId);
        this.menu.disconnect(this._menuId);
        this._clearRows();
        this._timers.forEach(id => GLib.source_remove(id));
        this._timers.clear();
        super.destroy();
    }
});

export default class NotasRapidas extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._languageId = this._settings.connect('changed::language', () => {
            this._indicator.destroy();
            this._addIndicator();
        });
        this._addIndicator();
    }

    _addIndicator() {
        setLanguage(this._settings.get_string('language'));
        this._indicator = new NotesIndicator(this);
        Main.panel.addToStatusArea(this.uuid, this._indicator);
    }

    disable() {
        this._settings.disconnect(this._languageId);
        this._settings = null;
        this._indicator.destroy();
        this._indicator = null;
    }
}
