import sys, pathlib
OUT = pathlib.Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)

BOW = ('<div class="bow" aria-hidden="true"><i></i><svg viewBox="0 0 28 18"><path d="M14 9C9 2 2 3 3 8s7 3 11 1zM14 9c5-7 12-6 11-1s-7 3-11 1z" '
       'fill="none" stroke="#C9A227" stroke-width="1.4"/><path d="M13 10l-4 7M15 10l4 7" stroke="#C9A227" stroke-width="1.4" fill="none"/></svg><i></i></div>')

def bar(label): return f'<div class="bar">‹ {label}</div>'
def title(t, bow=False): return f'<h2 class="t">{t}</h2>' + (BOW if bow else '')
def h3(t, id_=''): return f'<h3 class="s"{f" id={id_!r}" if id_ else ""}>{t}</h3>'
def field(label, value, pen=False):
    return f'<div class="field"><label>{label}</label><div class="val"><span>{value}</span>{"<span class=pen>✎</span>" if pen else ""}</div></div>'
def pair(a, b): return f'<div class="pair">{a}{b}</div>'
def row(name, sub='', right='', cls=''):
    s = ''.join(f'<div class="sub">{x}</div>' for x in ([sub] if isinstance(sub, str) and sub else (sub or [])))
    return f'<div class="row {cls}"><div class="copy"><div class="name">{name}</div>{s}</div>{right}</div>'
def rows(items, div=False): return f'<div class="rows{" div" if div else ""}">{"".join(items)}</div>'
CHEV = '<span class="chev" aria-hidden="true">›</span>'
def link(t, cls=''): return f'<span class="link {cls}">{t}</span>'
def money(t): return f'<span class="money">{t}</span>'
def add(t): return f'<div class="add"><b>+</b>{t}</div>'
def btn(t): return f'<div class="btn">{t}</div>'
def acts(*xs): return f'<div class="acts">{"".join(xs)}</div>'
def aviso(t, warn=False): return f'<p class="aviso{" warn" if warn else ""}">{t}</p>'
def undo(t): return f'<div class="undo"><span class="body">{t}</span>{link("Deshacer")}</div>'
def tg(name, sub, on): return row(name, sub, f'<span class="tg{" on" if on else ""}" role="switch" aria-checked="{str(on).lower()}"></span>')
DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
def chips(on, skip=()): return '<div class="days">' + ''.join(f'<span class="chip{" on" if d in on else ""}">{d}</span>' for d in DAYS if d not in skip) + '</div>'
def sheet(inner): return f'<div class="scrim"></div><div class="sheet" role="dialog"><div class="grip"></div>{inner}</div>'
def scr(*xs): return f'<div class="scr">{"".join(xs)}</div>'

def phone(body, x2=False, scroll_to=None):
    sid = f' data-scroll="{scroll_to}"' if scroll_to else ''
    return f'<div class="phone{" x2" if x2 else ""}"{sid}>{body}</div>'

import re
def nb(html):
    # «4:00 p. m.» never splits: hour, «p.» and «m.» stay together (as formatShopClockTime does with U+00A0).
    return re.sub(r'(\d) ([ap])\. m\.', r'\1&nbsp;\2.&nbsp;m.', html)

def page(letter, name, lede, frames):
    figs = nb(''.join(f'<figure><figcaption>{cap}</figcaption>{ph}</figure>' for cap, ph in frames))
    lede = nb(lede)
    return f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>P-11 · Variante {letter} · {name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="p11.css"></head>
<body>
<div class="intro"><h1>P-11 · Variante {letter} · {name}</h1>{lede}
<p>Datos ficticios. Cada teléfono mide 360 × 800; el último marco repite la pantalla principal con el texto al 200 %.</p></div>
<div class="board">{figs}</div>
<script>
document.querySelectorAll('.phone[data-scroll]').forEach(function (p) {{
  var a = p.querySelector('#' + p.dataset.scroll); if (a) p.scrollTop = a.offsetTop - 56;
}});
</script>
</body></html>
'''

# ---------- shared data (ficticia) ----------
RULES = field('Días de vigencia', '3') + field('Anticipo para reservar (%)', '50')
T_MAN = ('Mañana', '11:00 a. m. a 2:00 p. m.', 'Martes a sábado')
T_LUN = ('Mañana de lunes', '12:00 a 2:00 p. m.', 'Lunes')
T_TAR = ('Tarde', '4:00 a 7:00 p. m.', 'Lunes a sábado')
ZONES = [('Zona Centro', '$90'), ('Zona Norte', '$120'), ('Zona Sur', '$120'), ('Fuera de la ciudad', '$250')]
DATES = ['25 de diciembre', '1 de enero de 2027']

# ---------- Variante A: todo en Reglas, edición en el lugar ----------
def a_main(edit=False, after=False):
    tur = []
    for n, h, d in (T_MAN, T_LUN, T_TAR):
        if n == 'Tarde' and edit:
            tur.append('<div id="ed">' + field('Nombre', 'Tarde') + pair(field('Empieza', '4:00 p. m.'), field('Termina', '8:00 p. m.'))
                       + '<div class="field"><label>Días</label></div>' + chips(DAYS[:6])
                       + btn('Guardar turno') + acts(link('Cancelar'), link('Apagar turno', 'ink')) + '</div>')
        elif n == 'Tarde' and after:
            tur.append('<div id="ed">' + row(n, '4:00 a 8:00 p. m. · lunes a sábado')
                       + aviso('4 pedidos ya apartados en Tarde conservan 4:00 a 7:00 p. m.')
                       + acts(link('Ver pedidos', 'ink'), link('Deshacer')) + '</div>')
        else:
            tur.append(row(n, f'{h} · {d.lower()}'))
    zones = [undo('Quitaste Zona Sur') if (after and z == 'Zona Sur') else row(z, '', money(c)) for z, c in ZONES]
    return bar('Ajustes') + scr(
        title('Reglas de tus cotizaciones', bow=True), RULES,
        h3('Turnos de envío'), rows(tur), add('Agregar turno'),
        h3('Días sin envío'), rows([row('Domingo', 'Cada semana')] + [row(d, '', link('Quitar')) for d in DATES]),
        add('Agregar fecha'),
        h3('Zonas de envío'), rows(zones, div=True), add('Agregar zona'))

A = page('A', 'De la casa: todo en Reglas',
 '<p>Las tres listas viven debajo de la vigencia y el anticipo, y cada fila se edita en su lugar, como «Fechas especiales» en Ajustes.</p>',
 [('<b>A1 · Reglas.</b> Turnos, días sin envío y zonas en la misma pantalla.', phone(a_main())),
  ('<b>A2 · Editar un turno en su lugar.</b> La fila se abre con nombre, horas y días.', phone(a_main(edit=True), scroll_to='ed')),
  ('<b>A3 · Después de guardar y de quitar una zona.</b> Los pedidos apartados conservan su horario; quitar se deshace ahí mismo.', phone(a_main(after=True), scroll_to='ed')),
  ('<b>A4 · Texto al 200 %.</b>', phone(a_main(), x2=True))])

# ---------- Variante B: la semana primero ----------
def b_reglas():
    return bar('Ajustes') + scr(title('Reglas de tus cotizaciones', bow=True), RULES,
        rows([row('Días y horas de envío', 'Lunes a sábado · 2 fechas sin envío', CHEV),
              row('Zonas de envío', '4 zonas, de $90 a $250', CHEV)]))

WEEK = [('Lunes', '12:00 a 2:00 p. m. · 4:00 a 7:00 p. m.')] + \
       [(d, '11:00 a. m. a 2:00 p. m. · 4:00 a 7:00 p. m.') for d in ('Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado')] + \
       [('Domingo', 'Sin envío')]

def b_envios(after=False):
    tur = []
    for n, h, d in (T_MAN, T_LUN, T_TAR):
        if after and n == 'Mañana':
            tur.append('<div id="ed">' + row(n, '11:00 a. m. a 4:30 p. m.')
                       + aviso('3 pedidos ya apartados en Mañana conservan 11:00 a. m. a 2:00 p. m.')
                       + acts(link('Ver pedidos', 'ink'), link('Deshacer')) + '</div>')
        else:
            tur.append(row(n, h))
    dates = [undo('Quitaste el 1 de enero de 2027') if (after and d.startswith('1 de enero')) else row(d, '', link('Quitar')) for d in DATES]
    return bar('Reglas') + scr(title('Días y horas de envío'),
        rows([row(d, h, '', 'off' if h == 'Sin envío' else '') for d, h in WEEK], div=True),
        h3('Fechas sin envío'), rows(dates), add('Agregar fecha'),
        h3('Turnos', 'tur'), rows(tur), add('Agregar turno'))

def b_day_sheet():
    return sheet('<div class="head"><span class="t2">Lunes</span>' + link('Listo', 'ink') + '</div>'
                 + rows([tg('Mañana', '11:00 a. m. a 2:00 p. m.', False), tg('Mañana de lunes', '12:00 a 2:00 p. m.', True),
                         tg('Tarde', '4:00 a 7:00 p. m.', True)]))

def b_shift_sheet():
    return sheet('<div class="head"><span class="t2">Mañana</span>' + link('Cancelar') + '</div>'
                 + field('Nombre', 'Mañana') + pair(field('Empieza', '11:00 a. m.'), field('Termina', '4:30 p. m.'))
                 + '<div class="field"><label>Días</label></div>' + chips(['Mar', 'Mié', 'Jue', 'Vie', 'Sáb'])
                 + aviso('Se cruza con Tarde de 4:00 a 4:30 p. m.', warn=True)
                 + btn('Guardar turno') + acts(link('Apagar turno', 'ink')))

def b_zonas():
    zs = [undo('Quitaste Zona Sur') if z == 'Zona Sur' else row(z, '', money(c)) for z, c in ZONES]
    return bar('Reglas') + scr(title('Zonas de envío'), rows(zs, div=True), add('Agregar zona'))

B = page('B', 'La semana primero',
 '<p>Reglas lleva a «Días y horas de envío». Lo más grande es la semana: qué sale cada día. Un día se ajusta en una hoja con un interruptor por turno; un turno (nombre, horas y días) se edita en su propia hoja. Las zonas tienen su pantalla.</p>',
 [('<b>B1 · Reglas.</b> Dos filas nuevas con su resumen.', phone(b_reglas())),
  ('<b>B2 · Días y horas de envío.</b> La semana, las fechas sin envío y los turnos.', phone(b_envios())),
  ('<b>B3 · Hoja de un día.</b> Qué turnos salen el lunes.', phone(b_envios() + b_day_sheet())),
  ('<b>B4 · Hoja de un turno.</b> Dos turnos que se cruzan se avisan, no se bloquean.', phone(b_envios() + b_shift_sheet())),
  ('<b>B5 · Después de guardar.</b> Los pedidos apartados conservan su horario; quitar una fecha se deshace en su lugar.', phone(b_envios(after=True), scroll_to='tur')),
  ('<b>B6 · Zonas de envío.</b> Quitar una zona se deshace en su lugar.', phone(b_zonas())),
  ('<b>B7 · Texto al 200 %.</b>', phone(b_envios(), x2=True))])

# ---------- Variante C: una pantalla por regla ----------
def c_reglas():
    return bar('Ajustes') + scr(title('Reglas de tus cotizaciones', bow=True), RULES,
        rows([row('Turnos de envío', '3 turnos, de lunes a sábado', CHEV),
              row('Días sin envío', 'Domingo y 2 fechas', CHEV),
              row('Zonas de envío', '4 zonas, de $90 a $250', CHEV)]))

def c_turnos():
    items = [row(n, [h, d]) for n, h, d in (T_MAN, T_LUN, T_TAR)] + \
            [row('Sábado temprano', ['9:00 a 11:00 a. m.', 'Apagado · 2 pedidos apartados'], '', 'off')]
    return bar('Reglas') + scr(title('Turnos de envío'), rows(items, div=True), add('Agregar turno'))

def c_new_sheet():
    return sheet('<div class="head"><span class="t2">Turno nuevo</span>' + link('Cancelar') + '</div>'
                 + field('Nombre', 'Noche') + pair(field('Empieza', '7:00 p. m.'), field('Termina', '9:00 p. m.'))
                 + '<div class="field"><label>Días</label></div>' + chips(['Vie', 'Sáb'])
                 + btn('Agregar turno'))

def c_dias(sheet_open=False):
    body = bar('Reglas') + scr(title('Días sin envío'),
        h3('Cada semana'), rows([row('Domingo', 'Ningún turno sale ese día', link('Ver turnos', 'ink'))]),
        h3('Fechas'), rows([row(d, '', link('Quitar')) for d in DATES]), add('Agregar fecha'))
    if sheet_open:
        body += sheet('<div class="head"><span class="t2">Fecha sin envío</span>' + link('Cancelar') + '</div>'
                      + field('Fecha', '24 de diciembre')
                      + aviso('Ya tienes 5 pedidos con envío el 24 de diciembre. Siguen apartados.', warn=True)
                      + btn('Agregar fecha'))
    return body

C = page('C', 'Una pantalla por regla',
 '<p>Reglas resume las tres reglas en filas; cada una abre su pantalla con su lista y una hoja corta para agregar o cambiar una fila.</p>',
 [('<b>C1 · Reglas.</b> Tres filas con su resumen.', phone(c_reglas())),
  ('<b>C2 · Turnos de envío.</b> Un turno apagado sigue a la vista mientras tenga pedidos.', phone(c_turnos())),
  ('<b>C3 · Hoja de un turno nuevo.</b> Nombre, horas y días.', phone(c_turnos() + c_new_sheet())),
  ('<b>C4 · Días sin envío.</b> El domingo sale de los turnos; las fechas se agregan aquí.', phone(c_dias())),
  ('<b>C5 · Agregar una fecha con pedidos.</b> El aviso cuenta los pedidos de ese día.', phone(c_dias(True))),
  ('<b>C6 · Texto al 200 %.</b>', phone(c_reglas(), x2=True))])


# ---------- Variante B, ronda 2: los días de un turno solo en la hoja del día ----------
def lines(*xs): return list(xs)
WEEK2 = [('Lunes', lines('Mañana de lunes · 12:00 a 2:00 p. m.', 'Tarde · 4:00 a 7:00 p. m.'))] + \
        [(d, lines('Mañana · 11:00 a. m. a 2:00 p. m.', 'Tarde · 4:00 a 7:00 p. m.')) for d in ('Martes', 'Miércoles', 'Jueves', 'Viernes')] + \
        [('Sábado', lines('Sábado temprano · 9:00 a 11:00 a. m.', 'Mañana · 11:00 a. m. a 2:00 p. m.', 'Tarde · 4:00 a 7:00 p. m.'))] + \
        [('Domingo', lines('Sin envío'))]
TURNOS2 = [('Mañana', '11:00 a. m. a 2:00 p. m.', 'Sale de martes a sábado'),
           ('Mañana de lunes', '12:00 a 2:00 p. m.', 'Sale el lunes'),
           ('Tarde', '4:00 a 7:00 p. m.', 'Sale de lunes a sábado'),
           ('Sábado temprano', '9:00 a 11:00 a. m.', 'Sale el sábado')]

def b2_envios(after=False):
    tur = []
    for n, h, d in TURNOS2:
        if after and n == 'Tarde':
            tur.append('<div id="ed">' + row(n, [ '4:00 a 8:00 p. m.', d])
                       + aviso('4 pedidos ya apartados en Tarde conservan 4:00 a 7:00 p. m.')
                       + acts(link('Ver pedidos', 'ink'), link('Deshacer')) + '</div>')
        else:
            tur.append(row(n, [h, d]))
    return bar('Reglas') + scr(title('Días y horas de envío'),
        rows([row(d, subs, '', 'off' if subs == ['Sin envío'] else '') for d, subs in WEEK2], div=True),
        h3('Fechas sin envío'), rows([row(d, '', link('Quitar')) for d in DATES]), add('Agregar fecha'),
        h3('Turnos', 'tur'), rows(tur))

def day_head(day, right): return f'<div class="head"><span class="t2">{day}</span>{right}</div>'

def b2_day_lunes():
    return sheet(day_head('Lunes', link('Listo', 'ink'))
        + rows([tg('Mañana', '11:00 a. m. a 2:00 p. m.', True), tg('Mañana de lunes', '12:00 a 2:00 p. m.', True),
                tg('Tarde', '4:00 a 7:00 p. m.', True)])
        + aviso('Mañana y Mañana de lunes se cruzan de 12:00 a 2:00 p. m.', warn=True)
        + add('Agregar turno') + acts(link('Copiar a otros días', 'ink')))

def b2_day_new():
    return sheet(day_head('Turno nuevo', link('Cancelar'))
        + '<p class="sub">Sale el martes</p>'
        + field('Nombre', 'Noche') + pair(field('Empieza', '7:00 p. m.'), field('Termina', '9:00 p. m.'))
        + btn('Agregar turno'))

def b2_day_copy():
    return sheet(day_head('Martes', link('Cancelar'))
        + '<p class="sub">Mañana, Tarde y Noche</p>'
        + '<div class="field"><label>Dejar igual que el martes</label></div>' + chips(['Mié', 'Jue', 'Vie', 'Sáb'], skip=('Mar',))
        + aviso('El sábado deja de tener Sábado temprano. Sus 2 pedidos apartados lo conservan.', warn=True)
        + btn('Igualar 4 días'))

def b2_after_copy():
    week = [(d, subs) for d, subs in WEEK2]
    same = lines('Mañana · 11:00 a. m. a 2:00 p. m.', 'Tarde · 4:00 a 7:00 p. m.', 'Noche · 7:00 a 9:00 p. m.')
    week = [(d, same if d in ('Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado') else subs) for d, subs in week]
    return bar('Reglas') + scr(title('Días y horas de envío'),
        '<div class="undo"><span class="body">Miércoles a sábado quedaron igual que el martes.</span>' + link('Deshacer') + '</div>',
        rows([row(d, subs, '', 'off' if subs == ['Sin envío'] else '') for d, subs in week], div=True))

def b2_shift_conflict():
    return sheet(day_head('Tarde', link('Cancelar'))
        + '<p class="sub">Sale de lunes a sábado</p>'
        + field('Nombre', 'Tarde') + pair(field('Empieza', '4:00 p. m.'), field('Termina', '7:30 p. m.'))
        + aviso('En el otro teléfono dejaron Tarde en 4:00 a 8:00 p. m. hace un momento.')
        + acts(link('Conservar la otra'), link('Usar la mía', 'ink'))
        + acts(link('Apagar turno', 'ink')))

B2 = page('B · ronda 2', 'La semana primero',
 '<p>Elegida por el orquestador con un ajuste: los días de un turno se cambian solo en la hoja del día. Cada fila de la semana nombra sus turnos. La hoja del turno guarda solo nombre y horas; un turno nuevo nace en un día y se copia a otros desde esa misma hoja.</p>',
 [('<b>R1 · Días y horas de envío.</b> Cada día nombra sus turnos; el domingo dice «Sin envío».', phone(b2_envios())),
  ('<b>R2 · Hoja del lunes.</b> Un interruptor por turno; el cruce se avisa aquí, donde ocurre.', phone(b2_envios() + b2_day_lunes())),
  ('<b>R3 · Turno nuevo desde el martes.</b> La misma hoja cambia de contenido; no se abre otra encima.', phone(b2_envios() + b2_day_new())),
  ('<b>R4 · Igualar otros días al martes.</b> Reemplaza sus turnos; antes de tocar, dice qué se va.', phone(b2_envios() + b2_day_copy())),
  ('<b>R4b · Después de igualar.</b> Un toque lo deshace.', phone(b2_after_copy())),
  ('<b>R5 · Dos teléfonos, el mismo turno.</b> Solo pregunta si los dos cambiaron la misma fila.', phone(b2_envios() + b2_shift_conflict())),
  ('<b>R6 · Después de guardar.</b> Los pedidos apartados conservan su horario.', phone(b2_envios(after=True), scroll_to='tur')),
  ('<b>R7 · Texto al 200 %.</b> La semana.', phone(b2_envios(), x2=True)),
  ('<b>R8 · Texto al 200 %.</b> La hoja del lunes.', phone(b2_envios() + b2_day_lunes(), x2=True))])

for name, html in (('prototipo-a.html', A), ('prototipo-b.html', B), ('prototipo-c.html', C), ('prototipo-b-ronda2.html', B2)):
    (OUT / name).write_text(html, encoding='utf-8')
print('ok')
