# Database

PostgreSQL plus Prisma is the production source of truth when DATABASE_URL is set. Until then entered records are browser-local and labelled as such. Soft delete, audit, indexes, unique constraints and transactions are modeled in prisma/schema.prisma.
