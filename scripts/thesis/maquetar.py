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


def apply_section_layout(source):
    """Insert cover/front/body section breaks in a copy of the DOCX. Returns temp path."""
    temp = Path(tempfile.mkdtemp(prefix="thesis-layout-")) / "layout.docx"
    with zipfile.ZipFile(source) as archive:
        document = archive.read("word/document.xml").decode("utf-8")
    base = re.search(r"<w:sectPr>.*?</w:sectPr>", document, re.S)
    if base is None:
        raise ValueError("El DOCX no contiene una sección base.")
    base = base.group(0)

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


def format_tables(doc):
    for table in doc.TextTables:
        columns = table.getColumns().getCount()
        rows = table.getRows().getCount()
        separators = list(table.TableColumnSeparators)
        if len(separators) == columns - 1 and all(s.IsVisible for s in separators):
            weights = [
                math.sqrt(max(18, min(200, max(len(table.getCellByPosition(c, r).String) for r in range(rows)))))
                for c in range(columns)
            ]
            total = sum(weights)
            relative = table.TableColumnRelativeSum
            for i, separator in enumerate(separators):
                separator.Position = round(relative * sum(weights[:i + 1]) / total)
            table.TableColumnSeparators = tuple(separators)

        spacing = uno.createUnoStruct("com.sun.star.style.LineSpacing")
        spacing.Mode = 0  # proportional
        spacing.Height = 100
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


def export(pipe, source, docx, pdf):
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
