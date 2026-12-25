// SPDX-License-Identifier: GPL-2.0-or-later
// Traduções. Para acrescentar um idioma, inclua o nome em LANGUAGES e uma
// tabela em STRINGS com as mesmas chaves (testes/testar.js confere).

import GLib from 'gi://GLib';

export const LANGUAGES = {pt: 'Português', en: 'English', es: 'Español'};

export const STRINGS = {
    pt: {
        title: 'Notas rápidas',
        add: 'Adicionar nota',
        newNote: 'Nova nota…',
        save: 'Salvar a nota (Enter)',
        empty: 'Nenhuma nota ainda',
        copy: 'Copiar',
        copied: 'Copiada para a área de transferência',
        countOne: '1 nota',
        countMany: '{n} notas',
        settings: 'Configurações',
        remove: 'Excluir',
        move: 'Mudar a posição',
        prefsLanguage: 'Idioma',
        prefsSystem: 'Idioma do sistema',
    },
    en: {
        title: 'Quick notes',
        add: 'Add a note',
        newNote: 'New note…',
        save: 'Save the note (Enter)',
        empty: 'No notes yet',
        copy: 'Copy',
        copied: 'Copied to the clipboard',
        countOne: '1 note',
        countMany: '{n} notes',
        settings: 'Settings',
        remove: 'Delete',
        move: 'Change position',
        prefsLanguage: 'Language',
        prefsSystem: 'System language',
    },
    es: {
        title: 'Notas rápidas',
        add: 'Añadir una nota',
        newNote: 'Nueva nota…',
        save: 'Guardar la nota (Enter)',
        empty: 'Aún no hay notas',
        copy: 'Copiar',
        copied: 'Copiada al portapapeles',
        countOne: '1 nota',
        countMany: '{n} notas',
        settings: 'Configuración',
        remove: 'Eliminar',
        move: 'Cambiar la posición',
        prefsLanguage: 'Idioma',
        prefsSystem: 'Idioma del sistema',
    },
};

let current = 'en';

// 'auto' usa o primeiro idioma do sistema que tenha tradução; sem nenhum, inglês.
export function pickLanguage(choice, systemNames) {
    if (choice in STRINGS)
        return choice;
    return systemNames.map(name => name.split(/[_.@]/)[0]).find(lang => lang in STRINGS) ?? 'en';
}

export function setLanguage(choice) {
    current = pickLanguage(choice, GLib.get_language_names());
}

export function tr(key, vars = {}) {
    return STRINGS[current][key].replace(/\{(\w+)\}/g, (m, name) => name in vars ? String(vars[name]) : m);
}
