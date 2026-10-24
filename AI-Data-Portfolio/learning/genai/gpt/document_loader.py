from pathlib import Path
from pypdf import PdfReader


def extract_text(pdf_path: str | Path) -> str:
    """Extract selectable text from a PDF. Scanned PDFs need OCR."""
    reader = PdfReader(str(pdf_path))
    pages = []
    for page in reader.pages:
        page_text = page.extract_text() or ""
        pages.append(page_text)
    return "\\n".join(pages)


if __name__ == "__main__":
    print("Import extract_text() and pass the path to a PDF you are allowed to process.")
