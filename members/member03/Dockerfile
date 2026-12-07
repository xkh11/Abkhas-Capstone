# Run both from the merge folder, because the API reads ../member01, ../member02 and ../member04 too
# Build:  docker build -t abkhas-api member03
# API:    docker run --rm -p 127.0.0.1:8000:8000 -v "${PWD}:/work" -w /work/member03 abkhas-api   then open http://127.0.0.1:8000/docs
FROM python:3.12-slim
# CPU build of torch: the default one pulls several GB of NVIDIA files
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY requirements.txt /tmp/
RUN pip install --no-cache-dir -r /tmp/requirements.txt
# keeps the downloaded language model inside the project folder
ENV HF_HOME=/work/.cache/huggingface PYTHONDONTWRITEBYTECODE=1
WORKDIR /work
EXPOSE 8000
CMD ["uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8000"]
