# Madhavan C. — Data Science & AI Portfolio

A curated collection of hands-on work across Python, data analysis, machine learning, GenAI foundations, dashboards, and small web applications.

> **Portfolio note:** The notebooks under `learning/` are learning/practice artifacts, not all production-ready projects. The projects under `projects/` are the best starting points for review. Each project README explains its current status and how to run it.

## Featured projects

| Project | Stack | What it demonstrates | Status |
|---|---|---|---|
| [VoiceAI](projects/voiceai/README.md) | Python, FastAPI, Kokoro, Faster-Whisper, HTML/CSS/JS | Local text-to-speech and speech-to-text web app | Prototype; test locally |
| [AI Knowledge Platform](projects/ai-knowledge-platform/README.md) | Python, FastAPI, Ollama, HTTPX | Versioned API and local-LLM integration | In development |
| [Power BI dashboards](projects/powerbi-dashboards/README.md) | Power BI | Dashboard/report files and related sample data | Requires Power BI Desktop |

## Learning areas

- Python, NumPy, pandas, data cleaning and exploratory analysis
- Supervised machine learning: regression, classification, trees, random forests, SVM, KNN
- Preprocessing: imputation, encoding, scaling, column transformers and model selection
- NLP/GenAI foundations: tokenization/vectorization practice, chunking, PDF text extraction, Hugging Face exploration and RAG concepts
- Web scraping practice and Excel/Power BI work

## Repository layout

```text
projects/
  voiceai/
  ai-knowledge-platform/
  image-compressor/
  powerbi-dashboards/
learning/
  python/
  machine-learning/
  genai/
  web-scraping/
  excel/
```

## Important

- Secrets, `.env` files, virtual environments, `.git` internals, Python cache files, personal images and bundled course-note PDFs/DOCX files were excluded from this curated copy.
- Notebook outputs and execution counts were cleared to make notebooks easier to review and rerun.
- Dataset provenance and licenses should be checked before redistributing any dataset publicly.
- The VoiceAI model downloads may take time and CPU inference may be slow. No model weights are included in this repository.
- Do not describe a prototype as production-ready until you have tested it, documented limitations, and added tests.


