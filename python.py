import asyncio

from backend.main import (
    search_documents,
    keyword_search_documents,
    hybrid_search_documents,
    rerank_documents
)

from backend.main import get_db_connection

with get_db_connection() as conn:

    rows = conn.execute("""
        SELECT chunk_index, content
        FROM document_chunks
        WHERE document_id = ?
        ORDER BY chunk_index
    """, ("b7017cce-4676-4e0f-bbe2-65e9f504aa67",)).fetchall()

    for row in rows:
        print(f"\nCHUNK {row['chunk_index']}")
        print(row["content"][:250])


async def main():

    question = "What are the main stages of a RAG pipeline?"

    semantic = await search_documents(question, top_k=5)
    keyword = await keyword_search_documents(question, top_k=5)
    hybrid = await hybrid_search_documents(question, top_k=5)
    reranked = await rerank_documents(
        question,
        await hybrid_search_documents(question, top_k=10),
        top_k=5
    )

    print("\n--- RERANKED ---")

    for result in reranked:
        print(
            f"Chunk: {result['chunk_index']} | "
            f"Content: {result['content'][:150]}"
        )

    print("\n--- SEMANTIC ---")
    for result in semantic:
        print(
            f"Chunk: {result['chunk_index']} | "
            f"Similarity: {result['similarity']:.4f}"
        )

    print("\n--- KEYWORD ---")
    for result in keyword:
        print(
            f"Chunk: {result['chunk_index']} | "
            f"BM25: {result['bm25_score']:.4f}"
        )

    print("\n--- HYBRID ---")
    for result in hybrid:
        print(
            f"Chunk: {result['chunk_index']} | "
            f"RRF: {result['rrf_score']:.5f} | "
            f"Semantic rank: {result['semantic_rank']} | "
            f"Keyword rank: {result['keyword_rank']}"
        )


asyncio.run(main())