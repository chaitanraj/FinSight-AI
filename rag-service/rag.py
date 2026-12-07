import os
import re
from dotenv import load_dotenv
import chromadb
from chromadb.utils.embedding_functions import DefaultEmbeddingFunction
from groq import (
    Groq,
    APIConnectionError,
    APIStatusError,
    APITimeoutError,
    AuthenticationError,
    PermissionDeniedError,
    RateLimitError,
)

load_dotenv()

GROQ_API_KEY = (os.getenv("GROQ_API_KEY") or "").strip()
GROQ_MODEL = (os.getenv("GROQ_MODEL") or "openai/gpt-oss-120b").strip()
GROQ_FAST_MODEL = (os.getenv("GROQ_FAST_MODEL") or "openai/gpt-oss-20b").strip()
HIBERNATING_MESSAGE = "Fin-AI is hibernating for now. Try again in a few hrs."


class GroqQuotaError(RuntimeError):
    pass
CHROMA_DIR = "chroma_db"

# ONNX-based embeddings (~100MB RAM vs ~500MB+ with PyTorch)
embedding_fn = DefaultEmbeddingFunction()
chroma_client = chromadb.PersistentClient(path=CHROMA_DIR)
collection = chroma_client.get_collection(name="langchain", embedding_function=embedding_fn)

# Groq client
client = Groq(api_key=GROQ_API_KEY, timeout=20.0, max_retries=1) if GROQ_API_KEY else None


def groq_generate(prompt: str, fast: bool = False) -> str:
    if client is None:
        raise RuntimeError(
            "Groq API key is missing. Set GROQ_API_KEY."
        )

    if GROQ_API_KEY.startswith("AIza"):
        raise RuntimeError(
            "Detected a Google key (AIza) for Groq. Configure GROQ_API_KEY with a valid Groq key."
        )

    candidate_models = [GROQ_FAST_MODEL, GROQ_MODEL] if fast else [
        GROQ_MODEL,
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
    ]

    seen_models = set()
    last_exc = None
    last_reason = None

    for model_name in candidate_models:
        if not model_name or model_name in seen_models:
            continue
        seen_models.add(model_name)

        extra_params = {"reasoning_effort": "low"} if model_name.startswith("openai/gpt-oss") else {}

        try:
            response = client.chat.completions.create(
                model=model_name,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                **extra_params,
            )

            if response.choices and response.choices[0].message:
                content = (response.choices[0].message.content or "").strip()
                if content:
                    return content

            print(f"[groq] model={model_name} returned an empty response", flush=True)

        except AuthenticationError as exc:
            print(f"[groq] model={model_name} auth error: {exc}", flush=True)
            raise RuntimeError(
                "Invalid GROQ_API_KEY. Update it with a valid Groq key."
            ) from exc

        except PermissionDeniedError as exc:
            print(f"[groq] model={model_name} permission denied: {exc}", flush=True)
            last_exc, last_reason = exc, "permission"

        except RateLimitError as exc:
            print(f"[groq] model={model_name} rate limited: {exc}", flush=True)
            last_exc, last_reason = exc, "rate_limit"

        except APITimeoutError as exc:
            print(f"[groq] model={model_name} timed out: {exc}", flush=True)
            last_exc, last_reason = exc, "timeout"

        except APIConnectionError as exc:
            print(f"[groq] model={model_name} connection error: {exc}", flush=True)
            last_exc, last_reason = exc, "connection"

        except APIStatusError as exc:
            body_text = str(getattr(exc, "body", "") or exc).lower()
            print(f"[groq] model={model_name} status={exc.status_code} error: {exc}", flush=True)
            if exc.status_code in (400, 404) and (
                "decommissioned" in body_text or "model_not_found" in body_text or "does not exist" in body_text
            ):
                last_reason = "model"
            elif exc.status_code >= 500:
                last_reason = "server"
            else:
                last_reason = "status"
            last_exc = exc

        except Exception as exc:
            print(f"[groq] model={model_name} unexpected error: {exc!r}", flush=True)
            last_exc, last_reason = exc, "unknown"

    if last_exc is not None:
        if last_reason == "rate_limit":
            raise GroqQuotaError(HIBERNATING_MESSAGE) from last_exc
        messages = {
            "permission": "Your Groq account does not have access to the configured models.",
            "rate_limit": "Groq rate limit reached. Please try again in a moment.",
            "timeout": "Groq took too long to respond. Please try again.",
            "connection": "Could not reach Groq. Please try again shortly.",
            "model": "Configured Groq models are unavailable or decommissioned. Update GROQ_MODEL.",
            "server": "Groq is having issues right now. Please try again later.",
        }
        raise RuntimeError(
            messages.get(last_reason, "Groq request failed. Verify GROQ_MODEL and model access for your Groq account.")
        ) from last_exc

    return "I don't know."


def rewrite_query(user_query: str) -> str:
    prompt = f"""
Rewrite the user query to improve document retrieval.

Rules:
- Make it more specific and searchable.
- If the query is about FinSight AI, tailor it for FinSight documentation retrieval.
- If the query is a general finance question, keep it as a clear finance search query.
- Do NOT answer the question.
- Do NOT change meaning.

User Query: {user_query}

Output format:
- Return only one rewritten search query.
- No markdown, no bullets, no quotes, no explanation.

Rewritten Query:
"""
    raw = groq_generate(prompt, fast=True)
    return normalize_rewritten_query(raw, user_query)


def normalize_rewritten_query(raw_text: str, fallback_query: str) -> str:
    if not raw_text:
        return fallback_query

    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    if not lines:
        return fallback_query

    for line in lines:
        normalized = re.sub(r"^rewritten query\s*[:\-]\s*", "", line, flags=re.IGNORECASE)
        normalized = normalized.strip().strip('"').strip("'")
        lowered = normalized.lower()

        if not normalized:
            continue
        if lowered.startswith(("here", "alternatively", "example", "option")):
            continue
        if normalized.startswith(("*", "-", "•")):
            continue

        return normalized

    return fallback_query


def rerank_docs(user_query: str, documents: list, metadatas: list):
    chunk_text = ""

    for i, text in enumerate(documents):
        chunk_text += f"\n\nCHUNK {i+1}:\n{text}\n"

    prompt = f"""
Select the BEST 5 chunks that directly contain the answer.

Return ONLY chunk numbers as comma-separated values.
Example: 2,5,6

User Question:
{user_query}

Chunks:
{chunk_text}

Best Chunk Numbers:
"""

    response = groq_generate(prompt, fast=True)

    indices = []
    for part in response.split(","):
        part = part.strip()
        if part.isdigit():
            indices.append(int(part) - 1)

    reranked_docs, reranked_meta = [], []
    for idx in indices:
        if 0 <= idx < len(documents):
            reranked_docs.append(documents[idx])
            reranked_meta.append(metadatas[idx])

    if not reranked_docs:
        return documents[:5], metadatas[:5]

    return reranked_docs[:5], reranked_meta[:5]


def build_prompt(context: str, user_query: str) -> str:
    return f"""
You are FinSight AI Assistant — a helpful financial intelligence chatbot.

You have TWO knowledge sources:
1. FinSight AI documentation (provided below as CONTEXT).
2. Your own broad knowledge of personal finance, investing, budgeting, and economics.

HOW TO ANSWER:
- If the CONTEXT contains a relevant answer, use it.
- If the question is a general finance topic (e.g. SIP, RD, mutual funds, budgeting tips, tax), answer confidently using your finance knowledge. Do NOT say "not found in documentation".
- Only say you cannot help if the question is completely outside finance AND not in context.
- Do NOT invent FinSight AI features not present in context.
- Features marked as "future scope" in the context are NOT available yet. Never present them as current features.
- Currently, the ONLY way to add expenses in FinSight AI is manually, using the "Add Expense" button on the Dashboard. There is no bank sync, bank integration, account linking, or CSV import yet.
- FinSight AI is completely free. There is no pricing, no paid plan, no premium tier, and no subscription.
- Be concrete, specific, and helpful. Explain concepts clearly for a beginner.

OUTPUT FORMAT:
- Line 1: a direct one-sentence summary answering the question.
- Then a short paragraph with 2 to 4 sentences explaining further.
- Then 3 to 6 bullet points using "- " for key facts, steps, or benefits.
- Do not add markdown headings or titles.
- Do not add disclaimers like "based on documentation" or "this is general knowledge".

CONTEXT (FinSight AI Documentation):
{context}

USER QUESTION:
{user_query}

FINAL ANSWER:
"""


def format_answer_for_ui(answer: str) -> dict:
    cleaned = (answer or "I don't know.").strip()
    lines = [line.strip() for line in cleaned.splitlines() if line.strip()]

    highlights = []
    body_lines = []

    for line in lines:
        if line.startswith(("* ", "- ", "• ")):
            highlights.append(line[2:].strip())
        else:
            body_lines.append(line)

    summary = body_lines[0] if body_lines else (highlights[0] if highlights else cleaned)
    body = "\n".join(body_lines[1:]) if len(body_lines) > 1 else ""

    if not highlights and body:
        sentences = [part.strip() for part in re.split(r"(?<=[.!?])\s+", body) if part.strip()]
        if len(sentences) > 1:
            highlights = sentences[:4]

    if not body and highlights:
        body = " ".join(highlights[:2])

    return {
        "answer": cleaned,
        "summary": summary,
        "body": body,
        "highlights": highlights[:6],
    }


def dedupe_sources(sources: list) -> list:
    seen = set()
    deduped = []

    for src in sources:
        key = (
            src.get("source", "unknown"),
            src.get("page", "unknown"),
            src.get("title", "unknown"),
        )
        if key in seen:
            continue
        seen.add(key)
        deduped.append(src)

    return deduped


def get_rag_response(user_query: str):
    rewritten_query = rewrite_query(user_query)

    results = collection.query(query_texts=[rewritten_query], n_results=12)
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]

    if not documents:
        # No docs found — answer using general knowledge
        fallback_prompt = build_prompt("No relevant documentation found.", user_query)
        fallback_answer = groq_generate(fallback_prompt)
        ui_payload = format_answer_for_ui(fallback_answer)
        return {
            "answer": ui_payload["answer"],
            "summary": ui_payload["summary"],
            "body": ui_payload["body"],
            "highlights": ui_payload["highlights"],
            "sources": [],
            "source_count": 0,
            "rewritten_query": rewritten_query
        }

    documents, metadatas = rerank_docs(user_query, documents, metadatas)

    context_parts = []
    sources = []

    for text, meta in zip(documents, metadatas):
        context_parts.append(text)
        sources.append({
            "source": (meta or {}).get("source", "unknown"),
            "page": (meta or {}).get("page", "unknown"),
            "title": (meta or {}).get("title", "unknown"),
        })

    context = "\n\n---\n\n".join(context_parts)

    prompt = build_prompt(context, user_query)
    answer = groq_generate(prompt)
    ui_payload = format_answer_for_ui(answer)
    sources = dedupe_sources(sources)

    return {
        "answer": ui_payload["answer"],
        "summary": ui_payload["summary"],
        "body": ui_payload["body"],
        "highlights": ui_payload["highlights"],
        "sources": sources,
        "source_count": len(sources),
        "rewritten_query": rewritten_query
    }
