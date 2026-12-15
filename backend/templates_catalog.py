"""
Catalog of 10 authentic academic publication templates and LaTeX builders.
"""
import re
from typing import Dict, Any, List

TEMPLATES: List[Dict[str, Any]] = [
    {
        "id": "ieee_conf",
        "name": "IEEE Conference (2-Column Standard)",
        "short_name": "IEEE Conf",
        "publisher": "IEEE",
        "document_class": "\\documentclass[conference]{IEEEtran}",
        "columns": 2,
        "font_style": "Times-Roman",
        "accent": "#1E3A8A",
        "badge": "Most Popular",
        "description": "Official IEEEtran two-column conference proceedings layout with compact abstract, index terms, and balanced references.",
        "margins": {"top": 54, "bottom": 54, "left": 46, "right": 46},
    },
    {
        "id": "ieee_journal",
        "name": "IEEE Transactions / Journal (2-Column)",
        "short_name": "IEEE Trans",
        "publisher": "IEEE",
        "document_class": "\\documentclass[journal]{IEEEtran}",
        "columns": 2,
        "font_style": "Times-Roman",
        "accent": "#1E40AF",
        "badge": "Peer-Review Ready",
        "description": "IEEE Transactions journal format featuring running headers, biography block styling, and formal double-column typography.",
        "margins": {"top": 54, "bottom": 54, "left": 46, "right": 46},
    },
    {
        "id": "ieee_single",
        "name": "IEEE Single-Column Draft / Review Format",
        "short_name": "IEEE 1-Col",
        "publisher": "IEEE",
        "document_class": "\\documentclass[12pt,draftclsnofoot,onecolumn]{IEEEtran}",
        "columns": 1,
        "font_style": "Times-Roman",
        "accent": "#334155",
        "badge": "Reviewer Draft",
        "description": "Wide-margin single-column manuscript format preferred by IEEE reviewers and faculty advisors for inline annotations.",
        "margins": {"top": 64, "bottom": 64, "left": 72, "right": 72},
    },
    {
        "id": "springer_lncs",
        "name": "Springer LNCS (Lecture Notes in Computer Science)",
        "short_name": "Springer LNCS",
        "publisher": "Springer",
        "document_class": "\\documentclass[runningheads]{llncs}",
        "columns": 1,
        "font_style": "Times-Roman",
        "accent": "#0F766E",
        "badge": "CS Conferences",
        "description": "Classic Springer LNCS single-column monograph format with centered title block, ORCID-ready authors, and crisp theorem spacing.",
        "margins": {"top": 68, "bottom": 68, "left": 78, "right": 78},
    },
    {
        "id": "elsevier_2col",
        "name": "Elsevier (ScienceDirect 2-Column)",
        "short_name": "Elsevier 2-Col",
        "publisher": "Elsevier",
        "document_class": "\\documentclass[final,5p,times,twocolumn]{elsarticle}",
        "columns": 2,
        "font_style": "Times-Roman",
        "accent": "#C2410C",
        "badge": "ScienceDirect",
        "description": "Production 5p two-column ScienceDirect journal layout with framed abstract, highlights box, and structured affiliations.",
        "margins": {"top": 50, "bottom": 50, "left": 44, "right": 44},
    },
    {
        "id": "elsevier_1col",
        "name": "Elsevier (Single-Column Manuscript)",
        "short_name": "Elsevier 1-Col",
        "publisher": "Elsevier",
        "document_class": "\\documentclass[preprint,12pt]{elsarticle}",
        "columns": 1,
        "font_style": "Times-Roman",
        "accent": "#9A3412",
        "badge": "Submission Ready",
        "description": "Standard Elsevier preprint single-column layout for initial journal submission, with clean line spacing and keyword metadata.",
        "margins": {"top": 66, "bottom": 66, "left": 72, "right": 72},
    },
    {
        "id": "acm_sigconf",
        "name": "ACM SIGCONF (Computing Machinery)",
        "short_name": "ACM SIGCONF",
        "publisher": "ACM",
        "document_class": "\\documentclass[sigconf]{acmart}",
        "columns": 2,
        "font_style": "Helvetica",
        "accent": "#0369A1",
        "badge": "SIGGRAPH / CHI",
        "description": "Modern ACM Computing Machinery double-column template with CCS concepts block, ACM reference strip, and clean sans headings.",
        "margins": {"top": 54, "bottom": 56, "left": 48, "right": 48},
    },
    {
        "id": "nature_scirep",
        "name": "Nature / Scientific Reports Style",
        "short_name": "Nature Style",
        "publisher": "Nature Portfolio",
        "document_class": "\\documentclass[fleqn,10pt]{wlscirep}",
        "columns": 2,
        "font_style": "Helvetica",
        "accent": "#B91C1C",
        "badge": "High-Impact",
        "description": "Editorial Scientific Reports layout featuring bold title header, flush abstract summary, and crisp results-first hierarchy.",
        "margins": {"top": 52, "bottom": 52, "left": 48, "right": 48},
    },
    {
        "id": "mdpi_open",
        "name": "MDPI / Open-Access Standard",
        "short_name": "MDPI Open",
        "publisher": "MDPI",
        "document_class": "\\documentclass[journal,article,submit,pdftex,moreauthors]{Definitions/mdpi}",
        "columns": 1,
        "font_style": "Times-Roman",
        "accent": "#4338CA",
        "badge": "Open Access",
        "description": "Structured MDPI open-access article format with metadata sidebar, numbered sections, and standardized author contribution blocks.",
        "margins": {"top": 58, "bottom": 58, "left": 68, "right": 68},
    },
    {
        "id": "university_thesis",
        "name": "University B.Tech / M.Tech / PhD Thesis Chapter",
        "short_name": "Thesis Chapter",
        "publisher": "University Standard",
        "document_class": "\\documentclass[12pt,a4paper,oneside]{report}",
        "columns": 1,
        "font_style": "Times-Roman",
        "accent": "#854D0E",
        "badge": "Campus Ready",
        "description": "Binding-compliant university chapter layout with 1.5x line spacing, generous left binding margin, and formal chapter headers.",
        "margins": {"top": 72, "bottom": 72, "left": 86, "right": 64},
    },
]

TEMPLATE_BY_ID: Dict[str, Dict[str, Any]] = {t["id"]: t for t in TEMPLATES}


def get_template(template_id: str) -> Dict[str, Any]:
    return TEMPLATE_BY_ID.get(template_id, TEMPLATES[0])


_LATEX_ESCAPES = {
    "\\": r"\textbackslash{}",
    "&": r"\&",
    "%": r"\%",
    "$": r"\$",
    "#": r"\#",
    "_": r"\_",
    "{": r"\{",
    "}": r"\}",
    "~": r"\textasciitilde{}",
    "^": r"\textasciicircum{}",
}
_LATEX_ESCAPE_RE = re.compile("|".join(re.escape(k) for k in _LATEX_ESCAPES))


def escape_latex(text: str) -> str:
    # Single pass, so the braces in \textbackslash{} are not escaped again.
    if not text:
        return ""
    return _LATEX_ESCAPE_RE.sub(lambda m: _LATEX_ESCAPES[m.group(0)], text)


def build_latex_document(
    template_id: str,
    title: str,
    authors: str,
    abstract: str,
    keywords: List[str],
    sections: List[Dict[str, Any]],
    figures: List[Dict[str, Any]],
    references: List[str],
) -> str:
    tpl = get_template(template_id)
    doc_class = tpl["document_class"]
    # Use portable article fallback comment if custom publisher cls isn't bundled locally
    lines = [
        f"% Generated by IEEEfy — Template: {tpl['name']}",
        doc_class,
        "\\usepackage[utf8]{inputenc}",
        "\\usepackage{graphicx}",
        "\\usepackage{amsmath,amssymb}",
        "\\usepackage{booktabs}",
        "\\usepackage{hyperref}",
        "",
        f"\\title{{{escape_latex(title)}}}",
        f"\\author{{{escape_latex(authors)}}}",
        "",
        "\\begin{document}",
        "\\maketitle",
        "",
        "% IEEEFY_BLOCK:blk_abstract",
        "\\begin{abstract}",
        escape_latex(abstract),
        "\\end{abstract}",
        "",
    ]

    if keywords:
        kw_str = ", ".join(escape_latex(k) for k in keywords)
        if template_id.startswith("ieee"):
            lines.append(f"\\begin{{IEEEkeywords}}\n{kw_str}\n\\end{{IEEEkeywords}}\n")
        else:
            lines.append(f"\\noindent\\textbf{{Keywords:}} {kw_str}\n")

    fig_by_slot = {}
    for fig in figures:
        slot = fig.get("after_section_index", 2)
        fig_by_slot.setdefault(slot, []).append(fig)

    for idx, sec in enumerate(sections):
        block_id = sec.get("block_id", f"blk_sec_{idx + 1}")
        # \\section numbers itself, so drop a leading "I." / "2." from the heading.
        heading = escape_latex(re.sub(r"^([IVXLC]+|\d+(\.\d+)*)\.?\s+", "", sec.get("heading", f"Section {idx + 1}")))
        content = sec.get("content", "")
        lines.append(f"% IEEEFY_BLOCK:{block_id}")
        lines.append(f"\\section{{{heading}}}")
        for para in content.split("\n\n"):
            p = para.strip()
            if p:
                lines.append(escape_latex(p))
                lines.append("")

        if sec.get("equation"):
            lines.append("\\begin{equation}")
            lines.append(sec["equation"])
            lines.append("\\end{equation}\n")

        for fig in fig_by_slot.get(idx, []):
            fig_id = fig.get("id", f"fig_{idx+1}")
            fig_path = fig.get("filename", f"{fig_id}.png")
            # \\caption adds "Fig. N:" itself, so drop a leading "Fig. 1." from the caption.
            caption = escape_latex(re.sub(r"^(Fig\.?|Figure)\s*\d+[.:]?\s*", "", fig.get("caption", "System illustration."), flags=re.I))
            lines.extend([
                f"% IEEEFY_BLOCK:blk_{fig_id}",
                "\\begin{figure}[htbp]",
                "\\centering",
                f"\\includegraphics[width=0.92\\linewidth]{{{fig_path}}}",
                f"\\caption{{{caption}}}",
                f"\\label{{fig:{fig_id}}}",
                "\\end{figure}",
                "",
            ])

    if references:
        lines.append("% IEEEFY_BLOCK:blk_references")
        lines.append("\\begin{thebibliography}{99}")
        for i, ref in enumerate(references, 1):
            lines.append(f"\\bibitem{{ref{i}}} {escape_latex(ref)}")
        lines.append("\\end{thebibliography}")

    lines.append("\\end{document}")
    return "\n".join(lines)

