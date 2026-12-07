# The whole Abkhas server (site + assistant + recommender) in one container, for Render, Railway or a Hugging Face Docker Space.
# Build and try locally from the repo root:
#   docker build -t abkhas .
#   docker run --rm -p 8000:8000 -e OPENROUTER_API_KEY=... abkhas      then open http://127.0.0.1:8000
# Keys are passed as environment variables by the host (never baked into the image). Names: .env.example
FROM python:3.12-slim

# CPU build of torch first: the default one pulls several GB of NVIDIA files
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY rag/requirements.txt /app/rag/requirements.txt
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

WORKDIR /app
COPY . /app
# the recommender's language model (MiniLM) is downloaded once at build time, so the first visitor does not wait
ENV HF_HOME=/app/.cache/huggingface PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN python -c "from sentence_transformers import SentenceTransformer as S; S('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')" || true

# Render/Railway set PORT; Hugging Face Spaces use 7860 (set PORT=7860 there)
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
