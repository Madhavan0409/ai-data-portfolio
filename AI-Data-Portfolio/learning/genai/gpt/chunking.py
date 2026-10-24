def chunk_text(text: str, chunk_size: int, overlap: int) -> list[str]:
    """Split text into overlapping character chunks."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("overlap must satisfy 0 <= overlap < chunk_size")

    step = chunk_size - overlap
    return [text[i:i + chunk_size] for i in range(0, len(text), step)]


if __name__ == "__main__":
    sample = "ABCDEFGHIJ"
    print(chunk_text(sample, chunk_size=4, overlap=2))
