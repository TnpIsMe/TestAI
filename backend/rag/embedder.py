# backend/rag/embedder.py

from langchain_huggingface import HuggingFaceEmbeddings

# Sử dụng model all-MiniLM-L6-v2 từ sentence-transformers
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2",
    model_kwargs={"device": "cpu"},  # đổi thành "cuda" nếu có GPU
    encode_kwargs={"normalize_embeddings": True},
)
