// SPDX-License-Identifier: GPL-2.0-or-later
// Operações na lista de notas, cada uma {text, color}. `color` é a posição em
// COLORS. Todas as funções devolvem uma lista nova.

export const COLORS = ['#3ec7b0', '#6b8afd', '#c18cf2', '#f5c04a', '#f78c6b', '#57c7e3', '#e66f8f', '#9bd16b'];

// Junta textos e cores salvos. Nota sem cor salva recebe uma pela posição.
export const joinNotes = (texts, colors) => texts.map((text, i) => ({
    text, color: colors[i] in COLORS ? colors[i] : i % COLORS.length,
}));

// A nota nova recebe a cor menos usada, para as cores se repetirem o mínimo.
export function addNote(notes, text) {
    const note = text.trim();
    if (!note)
        return notes;
    const uses = COLORS.map((_, color) => notes.filter(n => n.color === color).length);
    return [...notes, {text: note, color: uses.indexOf(Math.min(...uses))}];
}

export const removeNote = (notes, index) => notes.filter((_, i) => i !== index);

// `slot` é o espaço entre as notas onde soltar: 0 = antes da primeira,
// notes.length = depois da última.
export function moveNote(notes, from, slot) {
    const to = slot > from ? slot - 1 : slot;
    if (!(from in notes) || to < 0 || to >= notes.length)
        return notes;
    const list = removeNote(notes, from);
    list.splice(to, 0, notes[from]);
    return list;
}
