# Notas Rápidas

Extensão do GNOME Shell (46) para notas rápidas na barra superior. O clique no
ícone mostra as notas já criadas e o **+** adiciona uma nova; cada uma pode ser
copiada, excluída ou arrastada para outra posição. Em português, inglês e
espanhol.

*GNOME Shell extension (46) for quick notes in the top bar. Click the icon to
see your notes and **+** to add a new one; each one can be copied, deleted or
dragged to another position. Available in English, Portuguese and Spanish.*

## Como usar

- O **+** abre o campo de texto; o **✓** ou **Enter** grava a nota; **Shift+Enter** quebra a linha.
- Os ícones de cada nota copiam, excluem e mudam a posição (arraste pela alça ou,
  com o foco nela, use as setas para cima e para baixo).
- Cada nota tem uma cor, que a acompanha quando muda de posição.
- A exclusão é imediata, sem confirmação.

## Privacidade

As notas ficam só no seu computador, nas configurações do GNOME (dconf), **sem
criptografia**: não use para guardar senhas. A extensão só escreve na área de
transferência, e apenas quando você clica em copiar. Nada é enviado para a internet.

## Instalar a partir do código

```bash
./instalar.sh
```

No Wayland, saia da sessão e entre de novo para o GNOME carregar a extensão.

## Desenvolvimento

- Testes: `gjs -m testes/testar.js`.
- Pacote para o extensions.gnome.org: `./empacotar.sh [pasta]`.

## Licença

GPL-2.0-or-later. Veja [LICENSE](LICENSE).
