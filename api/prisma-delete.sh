# Clear the app schema and Prisma's own schemas (`prisma`, plus the older
# `prisma_contract` of a database not yet moved) in the existing database.
yarn run dotenv run --override --file .env -- \
  sh -c 'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
    -c "DROP SCHEMA IF EXISTS public CASCADE" \
    -c "DROP SCHEMA IF EXISTS prisma_contract CASCADE" \
    -c "DROP SCHEMA IF EXISTS prisma CASCADE"'

# Recreate tables from the emitted contract.
yarn run dotenv run --override --file .env -- \
  yarn prisma db init

############ test env

  # Clear the app schema and Prisma's own schemas (`prisma`, plus the older
# `prisma_contract` of a database not yet moved) in the existing database.
yarn run dotenv run --override --file .env.test -- \
  sh -c 'psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
    -c "DROP SCHEMA IF EXISTS public CASCADE" \
    -c "DROP SCHEMA IF EXISTS prisma_contract CASCADE" \
    -c "DROP SCHEMA IF EXISTS prisma CASCADE"'

# Recreate tables from the emitted contract.
yarn run dotenv run --override --file .env.test -- \
  yarn prisma db init