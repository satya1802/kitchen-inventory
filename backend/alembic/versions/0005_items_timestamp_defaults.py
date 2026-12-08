"""Server-side defaults for items.created_at/updated_at (US-006).

A row inserted directly (bypassing the ORM, as the integration test fixtures that seed
items for GET /items do) names only id, account_id, name and note; without a database
default, created_at/updated_at are left null and the NOT NULL constraint rejects the
row. The ORM already sets both from Python (app/models.py's `default=_now`) when a row
is inserted through it; this migration gives the database the same default for
anything inserted directly.

Revision ID: 0005
Revises: 0004
"""

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.alter_column("items", "created_at", server_default=sa.text("now()"))
    op.alter_column("items", "updated_at", server_default=sa.text("now()"))


def downgrade() -> None:
    op.alter_column("items", "created_at", server_default=None)
    op.alter_column("items", "updated_at", server_default=None)
