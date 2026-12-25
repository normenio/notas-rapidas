// SPDX-License-Identifier: GPL-2.0-or-later
// Ícone da barra: uma caderneta com a quantidade de notas recortada na capa.
// O recorte deixa ver o fundo da barra, então funciona em temas claros e escuros.

import Cairo from 'cairo';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import PangoCairo from 'gi://PangoCairo';
import St from 'gi://St';

const GRID = 18;            // o desenho é feito numa grade de 18 × 18
const CENTER = [9.75, 9];   // centro da capa

function roundedRect(cr, x, y, w, h, r) {
    cr.newSubPath();
    cr.arc(x + w - r, y + r, r, -Math.PI / 2, 0);
    cr.arc(x + w - r, y + h - r, r, 0, Math.PI / 2);
    cr.arc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
    cr.arc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
    cr.closePath();
}

function drawPencil(cr) {
    cr.translate(...CENTER);
    cr.rotate(Math.PI / 4);
    cr.rectangle(-1.4, -5, 2.8, 1.5);
    cr.rectangle(-1.4, -2.8, 2.8, 4.8);
    cr.moveTo(-1.4, 2);
    cr.lineTo(1.4, 2);
    cr.lineTo(0, 5);
    cr.closePath();
    cr.fill();
}

function drawText(cr, text, font) {
    const layout = PangoCairo.create_layout(cr);
    const description = font.copy();
    description.set_weight(Pango.Weight.BOLD);
    description.set_absolute_size([10.5, 9.5, 6][text.length - 1] * Pango.SCALE);
    layout.set_font_description(description);
    layout.set_text(text, -1);
    // Centraliza pelo desenho dos algarismos, e não pela altura da linha.
    const [ink] = layout.get_extents();
    cr.moveTo(CENTER[0] - (ink.x + ink.width / 2) / Pango.SCALE, CENTER[1] - (ink.y + ink.height / 2) / Pango.SCALE);
    // Como contorno, para não herdar a suavização colorida (subpixel) das fontes.
    PangoCairo.layout_path(cr, layout);
    cr.fill();
}

export const NotebookIcon = GObject.registerClass(
class NotebookIcon extends St.DrawingArea {
    constructor(props) {
        super({style_class: 'notas-icon', ...props});
        this._total = 0;
    }

    set total(total) {
        this._total = total;
        this.queue_repaint();
    }

    vfunc_repaint() {
        const cr = this.get_context();
        const [width, height] = this.get_surface_size();
        const node = this.get_theme_node();
        const {red, green, blue, alpha} = node.get_foreground_color();
        cr.scale(width / GRID, height / GRID);
        cr.setSourceRGBA(red / 255, green / 255, blue / 255, alpha / 255);
        roundedRect(cr, 3, 1.5, 13.5, 15, 2.5);
        cr.fill();
        for (const y of [4.7, 8.2, 11.7]) {
            roundedRect(cr, 1.5, y, 3, 1.6, 0.8);
            cr.fill();
        }
        cr.setOperator(Cairo.Operator.DEST_OUT);
        cr.setSourceRGBA(0, 0, 0, 1);
        if (this._total === 0)
            drawPencil(cr);
        else
            drawText(cr, this._total > 99 ? '99+' : String(this._total), node.get_font());
        cr.$dispose();
    }
});
