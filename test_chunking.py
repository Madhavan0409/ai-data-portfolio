
import re


def chunk_text(
    text: str,
    page_number: int,
    chunk_size: int = 800,
    overlap: int = 150
) -> list[dict]:

    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError(
            "overlap must be non-negative and smaller than chunk_size"
        )

    lines = [line.strip() for line in text.splitlines()]

    list_pattern = re.compile(
        r"^(?:[-*•●▪◦]|\d+[.)])\s+"
    )

    def is_list_item(line):
        return bool(list_pattern.match(line))

    # Build logical blocks: paragraphs and heading/list groups.
    blocks = []
    i = 0

    while i < len(lines):

        if not lines[i]:
            i += 1
            continue

        # A heading immediately followed by a list.
        if (
            i + 1 < len(lines)
            and lines[i + 1]
            and is_list_item(lines[i + 1])
        ):
            group = [lines[i]]
            i += 1

            while i < len(lines) and is_list_item(lines[i]):
                group.append(lines[i])
                i += 1

            blocks.append(group)
            continue

        # Consecutive list items.
        if is_list_item(lines[i]):
            group = []

            while i < len(lines) and is_list_item(lines[i]):
                group.append(lines[i])
                i += 1

            blocks.append(group)
            continue

        # Ordinary paragraph.
        paragraph = [lines[i]]
        i += 1

        while (
            i < len(lines)
            and lines[i]
            and not is_list_item(lines[i])
        ):
            paragraph.append(lines[i])
            i += 1

        blocks.append([" ".join(paragraph)])

    chunks = []
    current_lines = []

    def save_chunk(content_lines):
        content = "\n".join(content_lines).strip()

        if content:
            chunks.append({
                "content": content,
                "page_number": page_number
            })

    def split_long_text(text):
        words = text.split()
        parts = []
        current = []

        for word in words:
            candidate = " ".join(current + [word])

            if len(candidate) <= chunk_size:
                current.append(word)
            else:
                if current:
                    parts.append(" ".join(current))

                # An individual oversized word cannot be split
                # without breaking the word.
                current = [word]

        if current:
            parts.append(" ".join(current))

        return parts

    # Pack logical blocks into chunks.
    for block in blocks:

        # Split oversized blocks at complete line boundaries.
        if any(len(line) > chunk_size for line in block):

            if current_lines:
                save_chunk(current_lines)
                current_lines = []

            for line in block:
                if len(line) <= chunk_size:
                    candidate = current_lines + [line]

                    if len("\n".join(candidate)) <= chunk_size:
                        current_lines = candidate
                    else:
                        save_chunk(current_lines)
                        current_lines = [line]
                else:
                    if current_lines:
                        save_chunk(current_lines)
                        current_lines = []

                    parts = split_long_text(line)

                    for part in parts[:-1]:
                        save_chunk([part])

                    if parts:
                        current_lines = [parts[-1]]

            continue

        candidate = current_lines + block

        if len("\n".join(candidate)) <= chunk_size:
            current_lines = candidate
        else:
            if current_lines:
                save_chunk(current_lines)

            current_lines = block.copy()

    if current_lines:
        save_chunk(current_lines)

    return chunks



test_text = """Introduction to RAG

The main stages

1. Ingest documents.
2. Extract text.
3. Clean text.
4. Split into chunks.
5. Generate embeddings.
6. Retrieve relevant chunks.
7. Generate an answer.
8. Return the answer.

Conclusion of the guide."""

test_chunks = chunk_text(
    test_text,
    page_number=1,
    chunk_size=100,
    overlap=20
)

for index, chunk in enumerate(test_chunks):
    print(f"\nChunk {index}")
    print(chunk["content"])
    print("Length:", len(chunk["content"]))

assert all(
    len(chunk["content"]) <= 100
    for chunk in test_chunks
)

assert all(
    chunk["page_number"] == 1
    for chunk in test_chunks
)

print("Chunk integrity checks passed!")