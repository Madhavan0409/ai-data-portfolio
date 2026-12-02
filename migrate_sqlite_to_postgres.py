
import os
import sqlite3
from pathlib import Path

import psycopg
from dotenv import load_dotenv

load_dotenv()

DB_PATH = Path("data/app.db")
DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing from .env")

if not DB_PATH.exists():
    raise FileNotFoundError(DB_PATH)

source = sqlite3.connect(DB_PATH)
source.row_factory = sqlite3.Row

try:
    with psycopg.connect(DATABASE_URL) as target:
        with target.cursor() as cur:

            # Parent tables first
            conversations = source.execute(
                "SELECT id, created_at, user_id FROM conversations"
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO conversations (id, created_at, user_id)
                VALUES (%s, %s, %s)
                """,
                [tuple(row) for row in conversations]
            )

            documents = source.execute(
                "SELECT id, filename, page_count, created_at, user_id "
                "FROM documents"
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO documents
                    (id, filename, page_count, created_at, user_id)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [tuple(row) for row in documents]
            )

            # Child tables
            messages = source.execute(
                """
                SELECT id, conversation_id, role, content, created_at
                FROM messages
                """
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO messages
                    (id, conversation_id, role, content, created_at)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [tuple(row) for row in messages]
            )

            chunks = source.execute(
                """
                SELECT id, document_id, chunk_index,
                       content, embedding, page_number
                FROM document_chunks
                """
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO document_chunks
                    (id, document_id, chunk_index,
                     content, embedding, page_number)
                VALUES (%s, %s, %s, %s, %s::jsonb, %s)
                """,
                [tuple(row) for row in chunks]
            )

            settings = source.execute(
                """
                SELECT user_id, theme, temperature,
                       response_style, updated_at
                FROM user_settings
                """
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO user_settings
                    (user_id, theme, temperature,
                     response_style, updated_at)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [tuple(row) for row in settings]
            )

            claims = source.execute(
                """
                SELECT singleton_id, user_id, claimed_at
                FROM legacy_data_claim
                """
            ).fetchall()

            cur.executemany(
                """
                INSERT INTO legacy_data_claim
                    (singleton_id, user_id, claimed_at)
                VALUES (%s, %s, %s)
                """,
                [tuple(row) for row in claims]
            )

            # Synchronize identity sequences after preserving IDs.
            cur.execute("""
                SELECT setval(
                    pg_get_serial_sequence('public.messages', 'id'),
                    COALESCE(MAX(id), 1),
                    MAX(id) IS NOT NULL
                )
                FROM messages
            """)

            cur.execute("""
                SELECT setval(
                    pg_get_serial_sequence('public.document_chunks', 'id'),
                    COALESCE(MAX(id), 1),
                    MAX(id) IS NOT NULL
                )
                FROM document_chunks
            """)

            # Verify destination counts before commit.
            expected = {
                "conversations": len(conversations),
                "messages": len(messages),
                "documents": len(documents),
                "document_chunks": len(chunks),
                "user_settings": len(settings),
                "legacy_data_claim": len(claims),
            }

            for table, expected_count in expected.items():
                cur.execute(f"SELECT COUNT(*) FROM {table}")
                actual = cur.fetchone()[0]

                if actual != expected_count:
                    raise RuntimeError(
                        f"{table}: expected {expected_count}, "
                        f"found {actual}"
                    )

            print("Migration counts verified:")
            for table, count in expected.items():
                print(f"{table}: {count}")

    print("\nMigration successful!")

finally:
    source.close()
