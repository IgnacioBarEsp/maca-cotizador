import math
import sys
import time
from pathlib import Path

import uno
from com.sun.star.beans import PropertyValue
from com.sun.star.connection import NoConnectException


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
    index.CreateFromMarks = False
    index.Level = 3 if caption is None else 1
    if caption:
        index.CreateFromLevelParagraphStyles = True
        uno.invoke(index.LevelParagraphStyles, "replaceByIndex", (0, uno.Any("[]string", (caption,))))
    doc.Text.insertTextContent(target, index, True)
    return index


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
    try:
        doc = desktop.loadComponentFromURL(Path(source).as_uri(), "_blank", 0, (
            property_value("Hidden", True),
            property_value("UpdateDocMode", 0),
            property_value("MacroExecutionMode", 0),
        ))
        if doc is None:
            raise RuntimeError("LibreOffice no pudo abrir el DOCX.")
        format_tables(doc)
        indexes = [
            add_index(doc, "THESISINDEXCONTENTS"),
            add_index(doc, "THESISINDEXTABLES", "Thesis Table Caption"),
            add_index(doc, "THESISINDEXFIGURES", "Thesis Figure Caption"),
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


if __name__ == "__main__":
    export(*sys.argv[1:])
