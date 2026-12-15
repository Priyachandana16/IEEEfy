"""
Document compilation engine for IEEEfy:
- Generates authentic .tex source
- Compiles via Tectonic when installed, with a high-craft ReportLab academic PDF renderer
  that emits an exact normalized coordinate source map for the Snipping-Tool visual editor
- Exports .docx via Pandoc (when installed) or python-docx
- Packages .tex + figures + .bib into a clean ZIP archive
"""
import io
import os
import shutil
import subprocess
import tempfile
import zipfile
from typing import Any, Dict, List, Optional, Tuple

from docx import Document as DocxDocument
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfgen import canvas as rl_canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image as RLImage,
    NextPageTemplate,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
)

from templates_catalog import build_latex_document, get_template


class TrackedParagraph(Paragraph):
    """Paragraph flowable that records its rendered bounding box in normalized coordinates."""

    def __init__(
        self,
        text: Optional[str],
        style: ParagraphStyle,
        block_id: str = "",
        label: str = "",
        tracker: Optional[List[Dict[str, Any]]] = None,
        **kwargs: Any,
    ):
        # ReportLab's Paragraph.split() re-instantiates the class as
        # cls(None, style, bulletText=..., frags=...), so accept and forward those kwargs.
        super().__init__(text, style, **kwargs)
        self.block_id = block_id
        self.label = label
        self.tracker = tracker

    def split(self, availWidth, availHeight):
        parts = super().split(availWidth, availHeight)
        # Pieces of a paragraph that flows across columns/pages keep the same block id,
        # so each piece is recorded in the source map.
        for part in parts:
            if isinstance(part, TrackedParagraph):
                part.block_id = self.block_id
                part.label = self.label
                part.tracker = self.tracker
        return parts

    def drawOn(self, canv, x, y, _sW=0):
        super().drawOn(canv, x, y, _sW)
        if self.tracker is None:
            return
        page_w, page_h = LETTER
        page_num = canv.getPageNumber()
        # ReportLab origin is bottom-left; convert to top-left normalized [0, 1]
        top_y = page_h - (y + self.height)
        self.tracker.append({
            "block_id": self.block_id,
            "label": self.label,
            "page": page_num,
            "x": round(max(0.0, x / page_w), 4),
            "y": round(max(0.0, top_y / page_h), 4),
            "width": round(min(1.0, self.width / page_w), 4),
            "height": round(min(1.0, self.height / page_h), 4),
        })


class TrackedImage(RLImage):
    """Image flowable that records its bounding box."""

    def __init__(self, filename, width=None, height=None, block_id="", label="", tracker=None):
        super().__init__(filename, width=width, height=height)
        self.block_id = block_id
        self.label = label
        self.tracker = tracker if tracker is not None else []

    def drawOn(self, canv, x, y, _sW=0):
        super().drawOn(canv, x, y, _sW)
        page_w, page_h = LETTER
        page_num = canv.getPageNumber()
        top_y = page_h - (y + self.drawHeight)
        self.tracker.append({
            "block_id": self.block_id,
            "label": self.label,
            "page": page_num,
            "x": round(max(0.0, x / page_w), 4),
            "y": round(max(0.0, top_y / page_h), 4),
            "width": round(min(1.0, self.drawWidth / page_w), 4),
            "height": round(min(1.0, self.drawHeight / page_h), 4),
        })


def _merge_source_map(raw_boxes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Merges multi-fragment boxes for the same (block_id, page, column) into clean bounding regions.

    Grouping by column (the fragment's left edge) keeps a section that flows from the left
    column into the right column as two boxes, instead of one page-wide box that would
    swallow neighbouring sections in the snipping tool.
    """
    grouped: Dict[Tuple[str, int, float], Dict[str, Any]] = {}
    for b in raw_boxes:
        key = (b["block_id"], b["page"], round(b["x"], 2))
        if key not in grouped:
            grouped[key] = dict(b)
        else:
            cur = grouped[key]
            x1 = min(cur["x"], b["x"])
            y1 = min(cur["y"], b["y"])
            x2 = max(cur["x"] + cur["width"], b["x"] + b["width"])
            y2 = max(cur["y"] + cur["height"], b["y"] + b["height"])
            cur["x"] = round(x1, 4)
            cur["y"] = round(y1, 4)
            cur["width"] = round(x2 - x1, 4)
            cur["height"] = round(y2 - y1, 4)
    return list(grouped.values())


def _safe_xml(text: str) -> str:
    return (
        (text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def compile_pdf_reportlab(
    output_pdf_path: str,
    template_id: str,
    title: str,
    authors: str,
    abstract: str,
    keywords: List[str],
    sections: List[Dict[str, Any]],
    figures: List[Dict[str, Any]],
    references: List[str],
    watermark_preview: bool = False,
) -> Dict[str, Any]:
    tpl = get_template(template_id)
    page_w, page_h = LETTER
    margins = tpl["margins"]
    left_m = margins["left"]
    right_m = margins["right"]
    top_m = margins["top"]
    bottom_m = margins["bottom"]
    usable_w = page_w - left_m - right_m
    usable_h = page_h - top_m - bottom_m
    is_two_col = tpl["columns"] == 2
    font_regular = "Helvetica" if tpl["font_style"] == "Helvetica" else "Times-Roman"
    font_bold = "Helvetica-Bold" if tpl["font_style"] == "Helvetica" else "Times-Bold"
    font_italic = "Helvetica-Oblique" if tpl["font_style"] == "Helvetica" else "Times-Italic"

    tracker: List[Dict[str, Any]] = []

    def draw_page_chrome(canv: rl_canvas.Canvas, doc):
        canv.saveState()
        page_num = canv.getPageNumber()
        canv.setFont(font_regular, 8)
        canv.setFillColor(colors.HexColor("#555555"))
        header_txt = f"{tpl['short_name']} — {title[:55]}{'...' if len(title) > 55 else ''}"
        if page_num > 1 or template_id in ("ieee_journal", "springer_lncs"):
            canv.drawString(left_m, page_h - top_m + 18, header_txt)
            canv.drawRightString(page_w - right_m, page_h - top_m + 18, f"Page {page_num}")
        else:
            canv.drawCentredString(page_w / 2.0, bottom_m - 22, f"{page_num}")

        if watermark_preview:
            canv.saveState()
            canv.translate(page_w / 2.0, page_h / 2.0)
            canv.rotate(38)
            canv.setFont("Helvetica-Bold", 34)
            canv.setFillColor(colors.Color(0.55, 0.45, 0.25, alpha=0.14))
            canv.drawCentredString(0, 18, "IEEEfy PREVIEW")
            canv.setFont("Helvetica-Bold", 14)
            canv.drawCentredString(0, -14, "UNLOCK FULL EXPORT IN STUDIO (₹199)")
            canv.restoreState()

        canv.restoreState()

    os.makedirs(os.path.dirname(output_pdf_path), exist_ok=True)
    doc = BaseDocTemplate(
        output_pdf_path,
        pagesize=LETTER,
        leftMargin=left_m,
        rightMargin=right_m,
        topMargin=top_m,
        bottomMargin=bottom_m,
        title=title,
    )

    if is_two_col:
        gutter = 16
        col_w = (usable_w - gutter) / 2.0
        # First page: top full-width title banner frame + 2 columns underneath
        title_h = 132
        col_h_first = usable_h - title_h - 8
        first_frames = [
            Frame(left_m, page_h - top_m - title_h, usable_w, title_h, id="title_frame", topPadding=0, bottomPadding=4, leftPadding=0, rightPadding=0),
            Frame(left_m, bottom_m, col_w, col_h_first, id="col1_first", topPadding=4, bottomPadding=0, leftPadding=0, rightPadding=4),
            Frame(left_m + col_w + gutter, bottom_m, col_w, col_h_first, id="col2_first", topPadding=4, bottomPadding=0, leftPadding=4, rightPadding=0),
        ]
        later_frames = [
            Frame(left_m, bottom_m, col_w, usable_h, id="col1_later", topPadding=0, bottomPadding=0, leftPadding=0, rightPadding=4),
            Frame(left_m + col_w + gutter, bottom_m, col_w, usable_h, id="col2_later", topPadding=0, bottomPadding=0, leftPadding=4, rightPadding=0),
        ]
        doc.addPageTemplates([
            PageTemplate(id="FirstPage", frames=first_frames, onPage=draw_page_chrome),
            PageTemplate(id="LaterPages", frames=later_frames, onPage=draw_page_chrome),
        ])
        body_col_w = col_w - 8
    else:
        single_frame = [
            Frame(left_m, bottom_m, usable_w, usable_h, id="single_col", topPadding=4, bottomPadding=4, leftPadding=0, rightPadding=0)
        ]
        doc.addPageTemplates([
            PageTemplate(id="SinglePage", frames=single_frame, onPage=draw_page_chrome)
        ])
        body_col_w = usable_w - 8

    # Typography styles
    title_align = TA_LEFT if template_id in ("nature_scirep", "mdpi_open") else TA_CENTER
    s_title = ParagraphStyle(
        "PaperTitle",
        fontName=font_bold,
        fontSize=17 if is_two_col else 18,
        leading=21,
        alignment=title_align,
        textColor=colors.HexColor("#111111"),
        spaceAfter=6,
    )
    s_authors = ParagraphStyle(
        "PaperAuthors",
        fontName=font_italic,
        fontSize=10.5,
        leading=13,
        alignment=title_align,
        textColor=colors.HexColor("#333333"),
        spaceAfter=6,
    )
    s_meta = ParagraphStyle(
        "PaperMeta",
        fontName=font_regular,
        fontSize=8.5,
        leading=11,
        alignment=title_align,
        textColor=colors.HexColor("#666666"),
        spaceAfter=4,
    )
    s_abstract = ParagraphStyle(
        "AbstractBody",
        fontName=font_bold if template_id.startswith("ieee") else font_regular,
        fontSize=9,
        leading=11.5,
        alignment=TA_JUSTIFY,
        textColor=colors.HexColor("#1A1A1A"),
        spaceAfter=6,
    )
    s_keywords = ParagraphStyle(
        "KeywordsBody",
        fontName=font_italic,
        fontSize=8.5,
        leading=11,
        alignment=TA_JUSTIFY,
        textColor=colors.HexColor("#222222"),
        spaceAfter=8,
    )
    s_heading = ParagraphStyle(
        "SectionHeading",
        fontName=font_bold,
        fontSize=10.5 if is_two_col else 12,
        leading=14,
        alignment=TA_CENTER if template_id in ("ieee_conf", "ieee_journal") else TA_LEFT,
        textColor=colors.HexColor("#111111"),
        spaceBefore=8,
        spaceAfter=4,
    )
    s_body = ParagraphStyle(
        "SectionBody",
        fontName=font_regular,
        fontSize=9.5 if is_two_col else 10.5,
        leading=11.8 if is_two_col else 14.5,
        alignment=TA_JUSTIFY,
        firstLineIndent=10 if is_two_col else 0,
        textColor=colors.HexColor("#141414"),
        spaceAfter=4,
    )
    s_eq = ParagraphStyle(
        "EquationBlock",
        fontName="Courier",
        fontSize=8.5,
        leading=11,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=4,
        spaceAfter=6,
    )
    s_caption = ParagraphStyle(
        "FigureCaption",
        fontName=font_regular,
        fontSize=8.2,
        leading=10.5,
        alignment=TA_CENTER,
        textColor=colors.HexColor("#333333"),
        spaceBefore=3,
        spaceAfter=8,
    )
    s_ref = ParagraphStyle(
        "ReferenceItem",
        fontName=font_regular,
        fontSize=8.2,
        leading=10.2,
        alignment=TA_LEFT,
        textColor=colors.HexColor("#222222"),
        spaceAfter=3,
    )

    story: List[Any] = []
    story.append(TrackedParagraph(_safe_xml(title), s_title, "blk_title", "Paper Title", tracker))
    story.append(TrackedParagraph(_safe_xml(authors), s_authors, "blk_authors", "Authors", tracker))
    story.append(Paragraph(_safe_xml(f"{tpl['name']} • Prepared with IEEEfy Studio"), s_meta))

    if is_two_col:
        story.append(NextPageTemplate("LaterPages"))
        # Move out of the top title frame into column 1
        story.append(Spacer(1, 2))
        from reportlab.platypus import FrameBreak
        story.append(FrameBreak())

    # Abstract & Keywords
    abs_prefix = "<b><i>Abstract</i>—</b>" if template_id.startswith("ieee") else "<b>Abstract: </b>"
    story.append(TrackedParagraph(f"{abs_prefix}{_safe_xml(abstract)}", s_abstract, "blk_abstract", "Abstract", tracker))
    if keywords:
        kw_prefix = "<b><i>Index Terms</i>—</b>" if template_id.startswith("ieee") else "<b>Keywords: </b>"
        story.append(TrackedParagraph(f"{kw_prefix}{_safe_xml(', '.join(keywords))}", s_keywords, "blk_keywords", "Keywords", tracker))

    fig_by_slot: Dict[int, List[Dict[str, Any]]] = {}
    for fig in figures:
        slot = int(fig.get("after_section_index", 2))
        fig_by_slot.setdefault(slot, []).append(fig)

    for idx, sec in enumerate(sections):
        block_id = sec.get("block_id", f"blk_sec_{idx + 1}")
        heading = sec.get("heading", f"Section {idx + 1}")
        content = sec.get("content", "")
        story.append(TrackedParagraph(_safe_xml(heading), s_heading, block_id, heading, tracker))
        for para in content.split("\n\n"):
            p = para.strip()
            if p:
                story.append(TrackedParagraph(_safe_xml(p), s_body, block_id, heading, tracker))

        eq = (sec.get("equation") or "").strip()
        if eq:
            story.append(TrackedParagraph(f"<i>{_safe_xml(eq)}</i>   ({idx + 1})", s_eq, block_id, f"{heading} Equation", tracker))

        for fig in fig_by_slot.get(idx, []):
            fig_id = fig.get("id", f"fig_{idx + 1}")
            img_path = fig.get("file_path")
            caption = fig.get("caption", f"Fig. {idx + 1}. Technical illustration.")
            if img_path and os.path.exists(img_path):
                img_w = min(body_col_w - 6, 3.35 * inch if is_two_col else 5.2 * inch)
                img_h = img_w * 0.54
                story.append(Spacer(1, 4))
                story.append(TrackedImage(img_path, width=img_w, height=img_h, block_id=f"blk_{fig_id}", label=caption[:48], tracker=tracker))
                story.append(TrackedParagraph(_safe_xml(caption), s_caption, f"blk_{fig_id}", caption[:48], tracker))

    if references:
        story.append(TrackedParagraph("REFERENCES" if template_id.startswith("ieee") else "References", s_heading, "blk_references", "References", tracker))
        for i, ref in enumerate(references, 1):
            story.append(TrackedParagraph(f"[{i}] {_safe_xml(ref)}", s_ref, "blk_references", "References", tracker))

    if watermark_preview:
        # Keep preview to Page 1 only when strictly previewing free hook, OR build full doc and trim?
        # Building full doc keeps workspace snipping-tool interactive; we expose watermark_preview flag!
        pass

    doc.build(story)
    merged_map = _merge_source_map(tracker)

    from pypdf import PdfReader
    page_count = len(PdfReader(output_pdf_path).pages)

    return {
        "pdf_path": output_pdf_path,
        "page_count": page_count,
        "source_map": merged_map,
        "compiler": "reportlab_academic",
    }


def _clean_sections(sections: List[Any]) -> List[Dict[str, Any]]:
    """Drop malformed sections and remove the heading when the AI repeats it as the
    first line of the body (otherwise it is printed twice in PDF/DOCX/LaTeX)."""
    import re

    cleaned: List[Dict[str, Any]] = []
    for sec in sections or []:
        if not isinstance(sec, dict):
            continue
        sec = dict(sec)
        heading = (sec.get("heading") or "").strip()
        content = (sec.get("content") or "").lstrip()
        if heading:
            bare = re.sub(r"^([IVXLC]+|\d+(\.\d+)*)\.?\s+", "", heading)
            first, _, rest = content.partition("\n")
            first_norm = re.sub(r"[#*\s:.]+$", "", first.strip().lstrip("#* ").strip())
            if first_norm and first_norm.lower() in {heading.lower().rstrip(":."), bare.lower().rstrip(":.")}:
                content = rest.lstrip()
        sec["content"] = content
        cleaned.append(sec)
    return cleaned


def compile_project_outputs(
    project_dir: str,
    project_data: Dict[str, Any],
    watermark_preview: bool = False,
) -> Dict[str, Any]:
    """
    Compiles .tex, .pdf (using Tectonic if present, plus ReportLab coordinate-mapped PDF),
    .docx (using Pandoc if present, else python-docx), and .tex ZIP bundle.
    """
    os.makedirs(project_dir, exist_ok=True)
    template_id = project_data.get("template_id", "ieee_conf")
    title = project_data.get("title", "Untitled Research Paper")
    authors = project_data.get("authors", "Author Name, Department of Engineering")
    abstract = project_data.get("abstract", "")
    keywords = project_data.get("keywords", [])
    sections = _clean_sections(project_data.get("sections", []))
    figures = project_data.get("figures", [])
    references = project_data.get("references", [])

    tex_source = build_latex_document(
        template_id=template_id,
        title=title,
        authors=authors,
        abstract=abstract,
        keywords=keywords,
        sections=sections,
        figures=figures,
        references=references,
    )
    tex_path = os.path.join(project_dir, "paper.tex")
    with open(tex_path, "w", encoding="utf-8") as f:
        f.write(tex_source)

    pdf_path = os.path.join(project_dir, "paper.pdf")
    # Always build coordinate-mapped academic PDF first so source_map is 100% accurate
    pdf_result = compile_pdf_reportlab(
        output_pdf_path=pdf_path,
        template_id=template_id,
        title=title,
        authors=authors,
        abstract=abstract,
        keywords=keywords,
        sections=sections,
        figures=figures,
        references=references,
        watermark_preview=watermark_preview,
    )

    # Optionally attempt Tectonic if available on system
    tectonic_bin = shutil.which("tectonic")
    if tectonic_bin and not watermark_preview:
        try:
            proc = subprocess.run(
                [tectonic_bin, tex_path, "--outdir", project_dir],
                capture_output=True,
                text=True,
                timeout=45,
            )
            if proc.returncode == 0 and os.path.exists(pdf_path):
                pdf_result["compiler"] = "tectonic"
        except Exception:
            pass

    # Export DOCX
    docx_path = os.path.join(project_dir, "paper.docx")
    pandoc_bin = shutil.which("pandoc")
    docx_built = False
    if pandoc_bin:
        try:
            proc = subprocess.run(
                [pandoc_bin, tex_path, "-o", docx_path],
                capture_output=True,
                text=True,
                timeout=30,
            )
            docx_built = proc.returncode == 0 and os.path.exists(docx_path)
        except Exception:
            docx_built = False

    if not docx_built:
        _build_docx_fallback(docx_path, title, authors, abstract, keywords, sections, figures, references)

    # Export LaTeX ZIP
    zip_path = os.path.join(project_dir, "latex_bundle.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.write(tex_path, arcname="paper.tex")
        bib_content = "\n".join(f"% [{i}] {r}" for i, r in enumerate(references, 1))
        zf.writestr("references.txt", bib_content)
        for fig in figures:
            fp = fig.get("file_path")
            if fp and os.path.exists(fp):
                zf.write(fp, arcname=fig.get("filename", os.path.basename(fp)))

    return {
        "latex_source": tex_source,
        "pdf_path": pdf_path,
        "docx_path": docx_path,
        "zip_path": zip_path,
        "page_count": pdf_result["page_count"],
        "source_map": pdf_result["source_map"],
        "compiler": pdf_result["compiler"],
    }


def _build_docx_fallback(
    docx_path: str,
    title: str,
    authors: str,
    abstract: str,
    keywords: List[str],
    sections: List[Dict[str, Any]],
    figures: List[Dict[str, Any]],
    references: List[str],
) -> None:
    doc = DocxDocument()
    p_title = doc.add_heading(title, level=0)
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    p_auth = doc.add_paragraph(authors)
    p_auth.alignment = WD_ALIGN_PARAGRAPH.CENTER

    p_abs = doc.add_paragraph()
    run_abs_lbl = p_abs.add_run("Abstract—")
    run_abs_lbl.bold = True
    run_abs_lbl.italic = True
    p_abs.add_run(abstract)

    if keywords:
        p_kw = doc.add_paragraph()
        run_kw = p_kw.add_run("Index Terms—")
        run_kw.bold = True
        run_kw.italic = True
        p_kw.add_run(", ".join(keywords))

    fig_by_slot: Dict[int, List[Dict[str, Any]]] = {}
    for fig in figures:
        slot = int(fig.get("after_section_index", 2))
        fig_by_slot.setdefault(slot, []).append(fig)

    for idx, sec in enumerate(sections):
        doc.add_heading(sec.get("heading", f"Section {idx + 1}"), level=1)
        for para in sec.get("content", "").split("\n\n"):
            if para.strip():
                p = doc.add_paragraph(para.strip())
                p.paragraph_format.space_after = Pt(6)
        for fig in fig_by_slot.get(idx, []):
            fp = fig.get("file_path")
            if fp and os.path.exists(fp):
                doc.add_picture(fp, width=Inches(5.4))
                cap = doc.add_paragraph(fig.get("caption", "Figure"))
                cap.alignment = WD_ALIGN_PARAGRAPH.CENTER

    if references:
        doc.add_heading("References", level=1)
        for i, ref in enumerate(references, 1):
            doc.add_paragraph(f"[{i}] {ref}")

    doc.save(docx_path)

