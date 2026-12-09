# The whole Abkhas server (site + assistant + recommender) in one container.
# Works on Railway, Render or a Hugging Face Docker Space. Keys come from the host's environment variables,
# never from the image (names in .env.example).
#   docker build -t abkhas .
#   docker run --rm -p 8000:7860 -e OPENROUTER_API_KEY=... abkhas      then open http://127.0.0.1:8000
FROM python:3.12-slim

# CPU build of torch first: the default one pulls several GB of GPU files
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY rag/requirements.txt /app/rag/requirements.txt
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --no-cache-dir -r /app/backend/requirements.txt

WORKDIR /app
COPY . /app
ENV HF_HOME=/app/.cache/huggingface PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
# Done at build time so the first visitor does not wait: the recommender's MiniLM model and the RAG search index
RUN python -c "from sentence_transformers import SentenceTransformer as S; S('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')" \
 && python -c "import sys; sys.path.insert(0, 'rag'); from engine import Retriever; Retriever()"

# Hugging Face Spaces use 7860; Railway and Render set PORT themselves
ENV PORT=7860
EXPOSE 7860
# --proxy-headers: behind the host's proxy, rate limits see the visitor's address, not the proxy's
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers --forwarded-allow-ips='*'"]
