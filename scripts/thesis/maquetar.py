import json
import math
import re
import shutil
import sys
import tempfile
import time
import zipfile
from pathlib import Path

import uno
from com.sun.star.beans import PropertyValue
from com.sun.star.connection import NoConnectException

FRONT_MARKER = "THESISFRONTSTART"
BODY_MARKER = "THESISBODYSTART"
# 1701 twips = 3.0 cm; reference body margin stays at 1417 twips = 2.5 cm.
FRONT_LEFT_MARGIN = 1701
BODY_LEFT_MARGIN = 1417


def property_value(name, value):
    item = PropertyValue()
    item.Name = name
    item.Value = value
    return item


def connect(pipe):
    local = uno.getComponentContext()
    resolver = local.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", local)
    for _ in range(100):
        try:
            remote = resolver.resolve(f"uno:pipe,name={pipe};urp;StarOffice.ComponentContext")
            connect.context = remote
            return remote.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", remote)
        except NoConnectException:
            time.sleep(0.2)
    raise RuntimeError("LibreOffice no abrió el perfil de exportación.")


def add_index(doc, marker, caption=None):
    search = doc.createSearchDescriptor()
    search.SearchString = marker
    target = doc.findFirst(search)
    if target is None:
        raise ValueError(f"Falta el marcador {marker}.")
    index = doc.createInstance("com.sun.star.text.ContentIndex")
    index.Title = ""
    index.CreateFromOutline = caption is None
    index.CreateFromMarks = caption is None
    index.Level = 3 if caption is None else 1
    if caption:
        index.CreateFromLevelParagraphStyles = True
        uno.invoke(index.LevelParagraphStyles, "replaceByIndex", (0, uno.Any("[]string", (caption,))))
    doc.Text.insertTextContent(target, index, True)
    return index


def add_outline_entry(doc, heading):
    search = doc.createSearchDescriptor()
    search.SearchString = heading
    target = doc.findFirst(search)
    if target is None:
        raise ValueError(f"Falta el encabezado {heading}.")
    cursor = doc.Text.createTextCursorByRange(target)
    cursor.gotoStartOfParagraph(False)
    cursor.gotoEndOfParagraph(True)
    cursor.OutlineLevel = 1


def _paragraph_bounds(xml, text, last=False):
    hits = [m.start() for m in re.finditer(r"<w:t(?: [^>]*)?>" + re.escape(text) + r"</w:t>", xml)]
    if not hits:
        raise ValueError(f"Falta el marcador {text} en el DOCX.")
    pos = hits[-1] if last else hits[0]
    start = max(xml.rfind("<w:p>", 0, pos), xml.rfind("<w:p ", 0, pos))
    end = xml.find("</w:p>", pos) + len("</w:p>")
    if start < 0 or end < len("</w:p>"):
        raise ValueError(f"No se pudo ubicar el párrafo del marcador {text}.")
    return start, end


def _without_page_break(paragraph):
    block = re.search(r"<w:pPr>.*?</w:pPr>", paragraph, re.S)
    if not block:
        return paragraph
    ppr = block.group(0)
    if "<w:pageBreakBefore" not in ppr:
        return paragraph
    ppr = re.sub(r"<w:pageBreakBefore[^/]*/>", "", ppr)
    ppr = re.sub(r"<w:pageBreakBefore[^>]*>.*?</w:pageBreakBefore>", "", ppr, flags=re.S)
    return paragraph.replace(block.group(0), ppr, 1)


def _section(fmt, title_pg=False, left=BODY_LEFT_MARGIN, base=None):
    sect = base
    sect = re.sub(r"<w:pgNumType[^/]*/>", "", sect)
    sect = re.sub(r"<w:titlePg\s*/>", "", sect)
    numbering = f'<w:pgNumType w:fmt="{fmt}" w:start="1"/>'
    if "<w:formProt" in sect:
        sect = sect.replace("<w:formProt", numbering + "<w:formProt", 1)
    elif "<w:titlePg" in sect:
        sect = sect.replace("<w:titlePg", numbering + "<w:titlePg", 1)
    else:
        sect = sect.replace("</w:sectPr>", numbering + "</w:sectPr>", 1)
    if title_pg:
        sect = sect.replace("</w:sectPr>", "<w:titlePg/></w:sectPr>", 1)
    sect = re.sub(r'(<w:pgMar[^>]*w:left=")\d+(")', rf"\g<1>{left}\g<2>", sect)
    return sect


def _section_break_paragraph(sect):
    return (
        '<w:p><w:pPr><w:spacing w:before="0" w:after="0"/>'
        '<w:rPr><w:sz w:val="2"/></w:rPr>'
        f"{sect}</w:pPr></w:p>"
    )


def _strip_page_break_on(xml, text, last=False):
    start, end = _paragraph_bounds(xml, text, last)
    return xml[:start] + _without_page_break(xml[start:end]) + xml[end:]


# As in the ITESZ example, chapters I to VI and the Anexos open on their own page:
# the title alone, centered, in Arial bold 36 pt; the text starts on the next page.
DIVIDER = re.compile(r"^(CAPÍTULO [IVXLC]+\.|ANEXOS$)")
HEADING1 = re.compile(r'<w:p><w:pPr><w:pStyle w:val="Heading1"\s*/>(.*?)</w:pPr>(.*?)</w:p>', re.S)


def _break_before_next_paragraph(xml, position):
    start = xml.find("<w:p>", position)
    if start < 0:
        return xml
    if xml.startswith("<w:p><w:pPr>", start):
        insert = start + len("<w:p><w:pPr>")
        style = re.match(r"<w:pStyle [^>]*/>", xml[insert:])
        if style:
            insert += style.end()
        return xml[:insert] + "<w:pageBreakBefore/>" + xml[insert:]
    insert = start + len("<w:p>")
    return xml[:insert] + "<w:pPr><w:pageBreakBefore/></w:pPr>" + xml[insert:]


def chapter_dividers(xml):
    position = 0
    while True:
        match = HEADING1.search(xml, position)
        if match is None:
            return xml
        text = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", match.group(2)))
        if not DIVIDER.match(text):
            position = match.end()
            continue
        ppr = (
            '<w:pPr><w:pStyle w:val="Heading1"/>' + match.group(1)
            + '<w:spacing w:before="4800" w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>'
        )
        runs = re.sub(r"<w:r>(?:<w:rPr>(.*?)</w:rPr>)?",
                      lambda r: '<w:r><w:rPr>' + (r.group(1) or "") + '<w:sz w:val="72"/><w:szCs w:val="72"/></w:rPr>',
                      match.group(2))
        paragraph = "<w:p>" + ppr + runs + "</w:p>"
        xml = xml[:match.start()] + paragraph + xml[match.end():]
        xml = _break_before_next_paragraph(xml, match.start() + len(paragraph))
        position = match.start() + len(paragraph)


IMAGE_CAPTION = re.compile(r'<w:p(?: [^>]*)?>\s*<w:pPr>\s*<w:pStyle w:val="ImageCaption"\s*/>.*?</w:p>', re.S)


def drop_image_captions(xml):
    # Each figure already has its number and title above it; the alt text stays in the image description.
    return IMAGE_CAPTION.sub("", xml)


def apply_section_layout(source):
    """Insert cover/front/body section breaks in a copy of the DOCX. Returns temp path."""
    temp = Path(tempfile.mkdtemp(prefix="thesis-layout-")) / "layout.docx"
    with zipfile.ZipFile(source) as archive:
        document = archive.read("word/document.xml").decode("utf-8")
    base = re.search(r"<w:sectPr>.*?</w:sectPr>", document, re.S)
    if base is None:
        raise ValueError("El DOCX no contiene una sección base.")
    base = base.group(0)

    document = drop_image_captions(chapter_dividers(document))

    # Chapter I must start on the body section's first page, not after an extra blank page.
    document = _strip_page_break_on(document, "CAPÍTULO I. GENERALIDADES DEL PROYECTO", last=True)
    document = _strip_page_break_on(document, "AGRADECIMIENTOS")

    # The body marker becomes the end of the Roman-numbered front matter.
    body_start, body_end = _paragraph_bounds(document, BODY_MARKER, last=True)
    document = (
        document[:body_start]
        + _section_break_paragraph(_section("lowerRoman", False, FRONT_LEFT_MARGIN, base))
        + document[body_end:]
    )

    # The cover ends at this break: unnumbered first page and default body margins.
    front_start, front_end = _paragraph_bounds(document, FRONT_MARKER)
    document = (
        document[:front_start]
        + _section_break_paragraph(_section("decimal", True, BODY_LEFT_MARGIN, base))
        + document[front_end:]
    )

    # Final body section gets decimal numbering and the 2.5 cm text margin.
    last = document.rfind("<w:sectPr>")
    end = document.find("</w:sectPr>", last) + len("</w:sectPr>")
    document = document[:last] + _section("decimal", False, BODY_LEFT_MARGIN, base) + document[end:]

    with zipfile.ZipFile(source) as source_archive, zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED) as out:
        for item in source_archive.infolist():
            data = document.encode("utf-8") if item.filename == "word/document.xml" else source_archive.read(item.filename)
            out.writestr(item, data)
    return temp


BODY_WIDTH = 21590 - 2 * 2500  # Letter page with the 2.5 cm margins of the body, in 1/100 mm


def word_width(word):
    """Approximate width of a word in Arial bold at 10.5 pt, in 1/100 mm."""
    em = 10.5 * 2540 / 72
    units = 0
    for char in word:
        if char in "iljtfrI.,;:|!'()[]·-":
            units += 0.36
        elif char in "mwMW%@":
            units += 0.9
        elif char.isupper():
            units += 0.74
        else:
            units += 0.6
    return units * em


def column_shares(cells, width):
    """Share of the table width for each column, from the text of its cells.

    Longer columns get more room, but no column gets narrower than its longest word,
    so LibreOffice does not cut words in two.
    """
    weights = [math.sqrt(max(18, min(200, max(len(text) for text in column)))) for column in cells]
    floors = [
        min(0.4, (max([word_width(w) for text in column for w in re.split(r"\s+|(?<=[-–/])", text) if w] or [0]) + 250) / width)
        for column in cells
    ]
    if sum(floors) >= 1:
        return [floor / sum(floors) for floor in floors]
    fixed = set()
    while True:
        room = 1 - sum(floors[i] for i in fixed)
        total = sum(w for i, w in enumerate(weights) if i not in fixed) or 1
        shares = [floors[i] if i in fixed else room * w / total for i, w in enumerate(weights)]
        short = {i for i, share in enumerate(shares) if i not in fixed and share < floors[i]}
        if not short:
            return shares
        fixed |= short


def format_tables(doc):
    for table in doc.TextTables:
        columns = table.getColumns().getCount()
        rows = table.getRows().getCount()
        separators = list(table.TableColumnSeparators)
        if len(separators) == columns - 1 and all(s.IsVisible for s in separators):
            cells = [[table.getCellByPosition(c, r).String for r in range(rows)] for c in range(columns)]
            shares = column_shares(cells, BODY_WIDTH)
            relative = table.TableColumnRelativeSum
            for i, separator in enumerate(separators):
                separator.Position = round(relative * sum(shares[:i + 1]))
            table.TableColumnSeparators = tuple(separators)

        spacing = uno.createUnoStruct("com.sun.star.style.LineSpacing")
        spacing.Mode = 0  # proportional
        spacing.Height = 100
        # A row that fits in a page is not cut between two pages.
        for r in range(rows):
            table.getRows().getByIndex(r).IsSplitAllowed = False
        # The header and the first two rows stay together, so no page ends with a single row.
        together = range(min(2, rows - 1)) if rows > 3 else ()
        for name in table.getCellNames():
            cell = table.getCellByName(name)
            cursor = cell.createTextCursor()
            cursor.gotoStart(False)
            cursor.gotoEnd(True)
            cursor.CharHeight = 10.5
            cursor.ParaLineSpacing = spacing
            cursor.ParaTopMargin = 0
            cursor.ParaBottomMargin = 65
            cursor.ParaAdjust = uno.Enum("com.sun.star.style.ParagraphAdjust", "LEFT")
            if int(re.sub(r"\D", "", name)) - 1 in together:
                cursor.ParaKeepTogether = True


# Cover logos as in the ITESZ example: school and career on top, institutions at the bottom.
# Slot: (side, edge, height in 1/100 mm). Positions are measured on the Letter page.
LOGO_SLOTS = {
    "arribaIzquierda": ("left", "top", 2600),
    "arribaDerecha": ("right", "top", 2100),
    "abajoIzquierda": ("left", "bottom", 1700),
    "abajoDerecha": ("right", "bottom", 1700),
}
PAGE_WIDTH, PAGE_HEIGHT = 21590, 27940
LOGO_SIDE, LOGO_TOP, LOGO_BOTTOM = 2000, 1100, 1500


def add_cover_logos(doc, context, logos):
    if not logos:
        return
    provider = context.ServiceManager.createInstanceWithContext("com.sun.star.graphic.GraphicProvider", context)
    text = doc.Text
    cursor = text.createTextCursor()
    cursor.gotoStart(False)
    for slot, file in logos.items():
        side, edge, height = LOGO_SLOTS[slot]
        graphic = provider.queryGraphic((property_value("URL", Path(file).as_uri()),))
        if graphic is None:
            raise RuntimeError(f"LibreOffice no pudo abrir el logotipo {slot}.")
        pixels = graphic.SizePixel
        width = round(height * pixels.Width / pixels.Height)
        shape = doc.createInstance("com.sun.star.text.TextGraphicObject")
        shape.Graphic = graphic
        # Anchored to the cover's first paragraph but positioned against the whole page.
        shape.AnchorType = uno.Enum("com.sun.star.text.TextContentAnchorType", "AT_PARAGRAPH")
        text.insertTextContent(cursor, shape, False)
        size = uno.createUnoStruct("com.sun.star.awt.Size")
        size.Width, size.Height = width, height
        shape.Size = size
        shape.HoriOrient = 0  # NONE: use the position below
        shape.HoriOrientRelation = 7  # PAGE_FRAME
        shape.HoriOrientPosition = LOGO_SIDE if side == "left" else PAGE_WIDTH - LOGO_SIDE - width
        shape.VertOrient = 0
        shape.VertOrientRelation = 7
        shape.VertOrientPosition = LOGO_TOP if edge == "top" else PAGE_HEIGHT - LOGO_BOTTOM - height
        shape.TextWrap = uno.Enum("com.sun.star.text.WrapTextMode", "NONE")
        shape.Description = "Logotipo institucional"


def export(pipe, source, docx, pdf, logos_file=None):
    desktop = connect(pipe)
    doc = None
    layout = None
    try:
        layout = apply_section_layout(Path(source))
        doc = desktop.loadComponentFromURL(layout.as_uri(), "_blank", 0, (
            property_value("Hidden", True),
            property_value("UpdateDocMode", 0),
            property_value("MacroExecutionMode", 0),
        ))
        if doc is None:
            raise RuntimeError("LibreOffice no pudo abrir el DOCX.")
        format_tables(doc)
        logos = json.loads(Path(logos_file).read_text(encoding="utf-8")) if logos_file else {}
        add_cover_logos(doc, connect.context, logos)
        # The auxiliary indexes must also appear in the general index, as in the ITESZ example.
        for heading in ("ÍNDICE DE FIGURAS", "ÍNDICE DE TABLAS"):
            add_outline_entry(doc, heading)
        indexes = [
            add_index(doc, "THESISINDEXCONTENTS"),
            add_index(doc, "THESISINDEXFIGURES", "Thesis Figure Caption"),
            add_index(doc, "THESISINDEXTABLES", "Thesis Table Caption"),
        ]
        styles = doc.StyleFamilies.getByName("ParagraphStyles")
        for level in ("Contents 1", "Contents 2", "Contents 3"):
            if styles.hasByName(level):
                style = styles.getByName(level)
                style.CharFontName = "Arial"
                style.CharHeight = 10
        doc.refresh()
        # Inserting the indexes changes the layout that their page fields refer to.
        for _ in range(3):
            for index in indexes:
                index.update()
            doc.refresh()
        doc.storeAsURL(Path(docx).as_uri(), (property_value("FilterName", "Office Open XML Text"),))
        doc.storeToURL(Path(pdf).as_uri(), (property_value("FilterName", "writer_pdf_Export"),))
    finally:
        if doc:
            doc.close(True)
        desktop.terminate()
        if layout and layout.parent.exists():
            shutil.rmtree(layout.parent, ignore_errors=True)


if __name__ == "__main__":
    export(*sys.argv[1:])
