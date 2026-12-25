// SPDX-License-Identifier: GPL-2.0-or-later
import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

import {LANGUAGES, setLanguage, tr} from './i18n.js';

export default class NotasRapidasPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = window._settings = this.getSettings();
        setLanguage(settings.get_string('language'));

        const codes = ['auto', ...Object.keys(LANGUAGES)];
        const names = new Gtk.StringList({strings: [tr('prefsSystem'), ...Object.values(LANGUAGES)]});
        const language = new Adw.ComboRow({
            title: tr('prefsLanguage'),
            model: names,
            selected: codes.indexOf(settings.get_string('language')),
        });
        language.connect('notify::selected', () => {
            settings.set_string('language', codes[language.selected]);
            setLanguage(codes[language.selected]);
            language.title = tr('prefsLanguage');
        });

        const group = new Adw.PreferencesGroup();
        group.add(language);
        const page = new Adw.PreferencesPage();
        page.add(group);
        window.add(page);
    }
}
