-- CreateExtension
CREATE EXTENSION IF NOT EXISTS "postgis";

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(100) NOT NULL,
    "pin_hash" VARCHAR(255) NOT NULL,
    "role" VARCHAR(50) NOT NULL DEFAULT 'citizen',
    "reputation" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dumps" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "location" geography(Point, 4326) NOT NULL,
    "image_url" VARCHAR(500) NOT NULL,
    "waste_type" VARCHAR(100),
    "confidence" REAL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'pending',
    "verification_count" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dumps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dump_verifications" (
    "id" SERIAL NOT NULL,
    "dump_id" INTEGER,
    "user_id" INTEGER,
    "image_hash" VARCHAR(64) NOT NULL,
    "location" geography(Point, 4326) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dump_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tanks" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "location" geography(Point, 4326) NOT NULL,
    "image_url" VARCHAR(500) NOT NULL,
    "tank_type" VARCHAR(100),
    "fill_level" VARCHAR(50),
    "status" VARCHAR(50) NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tanks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recyclables" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "location" geography(Point, 4326) NOT NULL,
    "description" TEXT NOT NULL,
    "image_url" VARCHAR(500),
    "category" VARCHAR(100),
    "status" VARCHAR(50) NOT NULL DEFAULT 'open',
    "claimed_by" INTEGER,
    "claimed_at" TIMESTAMP(6),
    "delivered_at" TIMESTAMP(6),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recyclables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agencies" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "location" geography(Point, 4326) NOT NULL,
    "contact" VARCHAR(200),
    "email" VARCHAR(200),
    "phone" VARCHAR(50),
    "agency_type" VARCHAR(100),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reputation_history" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "action_type" VARCHAR(100) NOT NULL,
    "points" INTEGER NOT NULL,
    "reference_id" INTEGER,
    "reference_type" VARCHAR(50),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reputation_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE INDEX "idx_users_username" ON "users"("username");

-- CreateIndex
CREATE INDEX "idx_dumps_status" ON "dumps"("status");

-- CreateIndex
CREATE INDEX "idx_dumps_user_id" ON "dumps"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "dump_verifications_dump_id_user_id_key" ON "dump_verifications"("dump_id", "user_id");

-- CreateIndex
CREATE INDEX "idx_tanks_status" ON "tanks"("status");

-- CreateIndex
CREATE INDEX "idx_recyclables_status" ON "recyclables"("status");

-- CreateIndex
CREATE INDEX "idx_recyclables_claimed_by" ON "recyclables"("claimed_by");

-- AddForeignKey
ALTER TABLE "dumps" ADD CONSTRAINT "dumps_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dump_verifications" ADD CONSTRAINT "dump_verifications_dump_id_fkey" FOREIGN KEY ("dump_id") REFERENCES "dumps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dump_verifications" ADD CONSTRAINT "dump_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tanks" ADD CONSTRAINT "tanks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recyclables" ADD CONSTRAINT "recyclables_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recyclables" ADD CONSTRAINT "recyclables_claimed_by_fkey" FOREIGN KEY ("claimed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reputation_history" ADD CONSTRAINT "reputation_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
