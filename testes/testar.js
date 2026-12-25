// SPDX-License-Identifier: GPL-2.0-or-later
// gjs -m testes/testar.js
import System from 'system';
import GLib from 'gi://GLib';
import * as N from '../notas-rapidas@normenio.github.io/notas.js';
import * as I from '../notas-rapidas@normenio.github.io/i18n.js';

let bad = 0;
const eq = (name, got, want) => {
    const ok = JSON.stringify(got) === JSON.stringify(want);
    bad += !ok;
    print(`${ok ? 'ok   ' : 'FALHA'} ${name}${ok ? '' : `: ${JSON.stringify(got)} ≠ ${JSON.stringify(want)}`}`);
};

const abc = ['a', 'b', 'c'];
const two = N.joinNotes(['a', 'b'], []);
eq('notas antigas, sem cor, recebem uma', two, [{text: 'a', color: 0}, {text: 'b', color: 1}]);
eq('cor salva é mantida; inválida é trocada', N.joinNotes(['a', 'b'], [3, 99]).map(n => n.color), [3, 1]);
eq('nova nota vai para o fim, sem espaços nas pontas', N.addNote(two, '  d\ne '), [...two, {text: 'd\ne', color: 2}]);
eq('nova nota usa a cor livre', N.addNote(N.removeNote(two, 0), 'c').map(n => n.color), [1, 0]);
eq('nota vazia é ignorada', N.addNote(two, ' \n '), two);
eq('exclui só a escolhida', N.removeNote(['a', 'a', 'b'], 1), ['a', 'b']);
eq('move para o começo', N.moveNote(abc, 2, 0), ['c', 'a', 'b']);
eq('move para o fim', N.moveNote(abc, 0, 3), ['b', 'c', 'a']);
eq('move para o meio', N.moveNote(abc, 0, 2), ['b', 'a', 'c']);
eq('soltar no mesmo lugar', [N.moveNote(abc, 1, 1), N.moveNote(abc, 1, 2)], [abc, abc]);
eq('posição inválida', [N.moveNote(abc, 5, 0), N.moveNote(abc, 0, 9), N.moveNote(abc, 0, -1)], [abc, abc, abc]);
eq('a lista original não muda', abc, ['a', 'b', 'c']);

eq('idioma', [I.pickLanguage('auto', ['pt_BR.UTF-8', 'C']), I.pickLanguage('auto', ['fr_FR', 'C']), I.pickLanguage('es', ['pt_BR'])],
    ['pt', 'en', 'es']);
const dir = GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0]);
const code = ['extension', 'prefs'].map(f => new TextDecoder().decode(
    GLib.file_get_contents(`${dir}/../notas-rapidas@normenio.github.io/${f}.js`)[1])).join('');
const used = [...new Set([...code.matchAll(/\btr\('(\w+)'/g)].map(m => m[1]))].sort();
for (const l of Object.keys(I.LANGUAGES))
    eq(`tradução completa: ${l}`, Object.keys(I.STRINGS[l]).sort(), used);
System.exit(bad ? 1 : 0);
