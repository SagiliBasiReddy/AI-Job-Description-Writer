from io import BytesIO

from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer


def generate_pdf(record: dict) -> bytes:
    buffer = BytesIO()
    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=0.7 * inch,
        leftMargin=0.7 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "JobTitle",
        parent=styles["Heading1"],
        alignment=TA_CENTER,
        spaceAfter=18,
    )
    body_style = ParagraphStyle(
        "JobBody",
        parent=styles["BodyText"],
        leading=15,
        spaceAfter=8,
    )

    content = []
    title = record["content"]["job_title"]
    content.append(Paragraph(title, title_style))
    content.append(Spacer(1, 8))

    text = record.get("generated_description", "").strip()
    for line in text.splitlines():
        line = line.strip()
        if not line:
            content.append(Spacer(1, 6))
            continue
        safe_line = (
            line.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
        )
        if safe_line.startswith("**") or safe_line.startswith("#"):
            safe_line = safe_line.replace("**", "")
            content.append(Paragraph(safe_line, styles["Heading2"]))
        else:
            content.append(Paragraph(safe_line, body_style))

    document.build(content)
    return buffer.getvalue()