import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

// Isolated PostgreSQL engine and synthetic fixtures. No production connection.
const db = new PGlite();
const paymentId = "00000000-0000-4000-8000-000000000001";
const listingId = "00000000-0000-4000-8000-000000000002";
const otherPayment = "00000000-0000-4000-8000-000000000003";
const wantedId = "00000000-0000-4000-8000-000000000004";
const migration = await readFile(new URL("../../supabase/migrations/20261212010000_atomic_ai_receipt_settlement.sql", import.meta.url), "utf8");

await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create table public.listings(id uuid primary key, status text, stock integer default 1,
    bumped_at timestamptz, featured boolean default false, featured_until timestamptz,
    auto_bump_until timestamptz, expires_at timestamptz, sponsored_until timestamptz);
  create table public.payments(id uuid primary key, listing_id uuid, type text, amount bigint,
    status text, meta jsonb);
  create table public.receipt_hashes(hash text unique, payment_id uuid, amount numeric);
  create table public.wanted_listings(id uuid primary key, status text);
  create table public.wanted_unlocks(wanted_id uuid, unlocked_by_wa text, unique(wanted_id, unlocked_by_wa));
  create table public.seller_profiles(wa text primary key, subscription_tier text, subscription_expires_at timestamptz);
  create table public.admin_audit_events(action text, target_id text, metadata jsonb);
`);
await db.exec(migration);

async function reset(type = "iklan", meta = {}) {
  await db.exec("truncate listings, payments, receipt_hashes, wanted_listings, wanted_unlocks, seller_profiles, admin_audit_events");
  await db.query("insert into listings(id, status) values ($1, 'pending')", [listingId]);
  await db.query("insert into payments values ($1,$2,$3,1000,'pending',$4)", [paymentId, listingId, type, JSON.stringify(meta)]);
}
async function settle(id = paymentId, hash = "a".repeat(64), ref = "synthetic-ref", nominal = 1000) {
  const result = await db.query("select public.settle_ai_receipt_payment($1,$2,$3,$4) as result", [id, hash, nominal, ref]);
  return result.rows[0].result;
}
async function row(table) { return (await db.query(`select * from ${table}`)).rows[0]; }
async function count(table) { return Number((await db.query(`select count(*) as n from ${table}`)).rows[0].n); }

test("atomic AI receipt settlement in isolated PostgreSQL", async (t) => {
  try {
    await t.test("settles the bill and activates the listing together", async () => {
      await reset();
      assert.equal((await settle()).ok, true);
      assert.equal((await row("payments")).status, "paid");
      assert.equal((await row("payments")).meta.verification_source, "ai_receipt");
      assert.equal((await row("listings")).status, "active");
      assert.equal(await count("receipt_hashes"), 1);
      assert.equal(await count("admin_audit_events"), 1);
    });
    await t.test("a retry does not activate the same service again", async () => {
      await reset(); await settle();
      await db.exec("update listings set status = 'sold'");
      assert.equal((await settle()).already_paid, true);
      assert.equal((await row("listings")).status, "sold");
      assert.equal(await count("admin_audit_events"), 1);
    });
    for (const duplicate of ["hash", "reference"]) {
      await t.test(`rejects duplicate ${duplicate} across bills`, async () => {
        await reset(); await settle();
        await db.query("insert into payments values ($1,$2,'iklan',1000,'pending','{}')", [otherPayment, listingId]);
        await assert.rejects(settle(otherPayment, (duplicate === "hash" ? "a" : "b").repeat(64), duplicate === "reference" ? "synthetic-ref" : "different-ref"), /receipt_duplicate/);
        assert.equal((await db.query("select status from payments where id=$1", [otherPayment])).rows[0].status, "pending");
        assert.equal(await count("receipt_hashes"), 1);
      });
    }
    await t.test("a missing target rolls the whole transaction back", async () => {
      await reset(); await db.exec("delete from listings");
      await assert.rejects(settle(), /payment_target_invalid/);
      assert.equal((await row("payments")).status, "pending");
      assert.equal(await count("receipt_hashes"), 0);
    });
    await t.test("a late audit failure also rolls back payment, receipt and activation", async () => {
      await reset();
      await db.exec(`create function public.fail_test_audit() returns trigger language plpgsql as $$ begin raise exception 'synthetic_audit_failure'; end; $$;
        create trigger fail_audit before insert on admin_audit_events for each row execute function public.fail_test_audit();`);
      try {
        await assert.rejects(settle(), /synthetic_audit_failure/);
        assert.equal((await row("payments")).status, "pending");
        assert.equal((await row("listings")).status, "pending");
        assert.equal(await count("receipt_hashes"), 0);
      } finally { await db.exec("drop trigger fail_audit on admin_audit_events; drop function public.fail_test_audit()"); }
    });
    for (const [type, column] of [["bump", "bumped_at"], ["featured", "featured_until"], ["autobump", "auto_bump_until"], ["renewal", "expires_at"], ["sponsored", "sponsored_until"]]) {
      await t.test(`activates ${type}`, async () => {
        await reset(type); await db.exec("update listings set status='active'"); await settle();
        assert.ok((await row("listings"))[column]);
        assert.equal((await row("payments")).status, "paid");
      });
    }
    await t.test("activates Pro for the stored account", async () => {
      await reset("subscribe", { wa: "synthetic-account" });
      await db.exec("insert into seller_profiles(wa) values ('synthetic-account')"); await settle();
      assert.equal((await row("seller_profiles")).subscription_tier, "pro");
    });
    await t.test("marks sold-fee listings sold with zero stock", async () => {
      await reset("sold_fee"); await settle();
      assert.equal((await row("listings")).status, "sold");
      assert.equal((await row("listings")).stock, 0);
    });
    for (const kind of ["wanted_id", "unlock_wanted_id"]) {
      await t.test(`fulfills ${kind}`, async () => {
        await reset("wanted", { [kind]: wantedId, requester_wa: "synthetic-account" });
        await db.query("insert into wanted_listings values ($1,'pending')", [wantedId]); await settle();
        if (kind === "wanted_id") assert.equal((await row("wanted_listings")).status, "active");
        else assert.equal(await count("wanted_unlocks"), 1);
      });
    }
    await t.test("rejects underpayment and expired bills without side effects", async () => {
      await reset(); await assert.rejects(settle(paymentId, "a".repeat(64), "ref", 999), /receipt_amount_invalid/);
      await db.exec("update payments set status='expired'");
      await assert.rejects(settle(), /payment_not_pending/);
      assert.equal(await count("receipt_hashes"), 0);
    });
    await t.test("does not revive moderated listings", async () => {
      await reset(); await db.exec("update listings set status='suspended'");
      await assert.rejects(settle(), /payment_target_invalid/);
      assert.equal((await row("payments")).status, "pending");
    });
    await t.test("service role can settle with explicit table privileges", async () => {
      await reset();
      await db.exec("grant usage on schema public to service_role; grant select,insert,update on listings,payments,receipt_hashes,wanted_listings,wanted_unlocks,seller_profiles,admin_audit_events to service_role; set role service_role");
      try { assert.equal((await settle()).ok, true); }
      finally { await db.exec("reset role"); }
    });
    await t.test("anonymous and authenticated clients cannot invoke settlement", async () => {
      for (const role of ["anon", "authenticated"]) {
        await db.exec(`set role ${role}`);
        try { await assert.rejects(settle(), /permission denied/); }
        finally { await db.exec("reset role"); }
      }
    });
  } finally { await db.close(); }
});
