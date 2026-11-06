/**
 * Demo data seeder for VeloGrow.
 *
 * WHY THIS EXISTS
 * `profiles.id` is a foreign key into `auth.users`, so you can't just INSERT
 * fake rows into `profiles` via SQL — there'd be no matching auth user, and
 * login would be impossible anyway. This script uses the Supabase Admin API
 * to create *real* auth users (so you can log in as any of them to demo the
 * platform), then layers on listings, demand tickets, RFQ quotes, contracts
 * (across every status), messages, and credit events so the dashboard looks
 * like a live, populated platform.
 *
 * SECURITY — READ THIS
 * This script needs your Supabase **service role key**, which bypasses RLS
 * entirely. Get it from: Supabase Dashboard → Project Settings → API →
 * service_role secret.
 *   - NEVER put it in `.env` (that file is loaded by Vite and can end up in
 *     your client bundle). Pass it as a one-off environment variable instead.
 *   - NEVER commit it, NEVER deploy it, NEVER use it anywhere but this
 *     script running on your own machine.
 *   - Run this once against a dev/staging project, not production data.
 *
 * USAGE
 *   SUPABASE_URL=https://xgapwxohwsucdqztqpnz.supabase.co \
 *   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key \
 *   node scripts/seed-demo-data.mjs
 *
 * All demo accounts use the password: VeloGrowDemo2026!
 * Re-running the script is safe — it looks up existing users by email
 * instead of erroring on duplicates.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const DEMO_PASSWORD = 'VeloGrowDemo2026!';

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
  console.error('See the header comment in this file for usage.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ---- Demo cast ----------------------------------------------------------

const SELLERS = [
  { email: 'adaeze.farms@velogrow.demo', username: 'adaeze_farms', entity_type: 'cooperative', organization_name: 'Adaeze Farms Cooperative', first_name: null, last_name: null, seller_tier: 'tier2', completed_contracts_count: 9, credit_score: 81, region: 'Oyo State' },
  { email: 'bello.grains@velogrow.demo', username: 'bello_grains', entity_type: 'individual', organization_name: null, first_name: 'Ibrahim', last_name: 'Bello', seller_tier: 'tier1', completed_contracts_count: 5, credit_score: 68, region: 'Kano State' },
  { email: 'sunrise.agro@velogrow.demo', username: 'sunrise_agro', entity_type: 'individual', organization_name: null, first_name: 'Chinedu', last_name: 'Okafor', seller_tier: 'standard', completed_contracts_count: 1, credit_score: 54, region: 'Benue State' },
];

const BUYERS = [
  { email: 'lagos.foodmart@velogrow.demo', username: 'lagos_foodmart', entity_type: 'individual', organization_name: 'Lagos FoodMart Distributors', first_name: 'Funke', last_name: 'Adeyemi', region: 'Lagos State' },
  { email: 'northstar.trading@velogrow.demo', username: 'northstar_trading', entity_type: 'individual', organization_name: 'NorthStar Commodities Trading', first_name: 'Yusuf', last_name: 'Garba', region: 'Kaduna State' },
  { email: 'primeharvest.exports@velogrow.demo', username: 'primeharvest', entity_type: 'individual', organization_name: 'PrimeHarvest Exports', first_name: 'Ngozi', last_name: 'Eze', region: 'Rivers State' },
];

async function getOrCreateUser({ email, username, entity_type, role }) {
  // Look up by email first so re-runs are safe.
  const { data: existing } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  const found = existing?.users?.find((u) => u.email === email);
  if (found) return found;

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { username, entity_type, role },
  });
  if (error) throw new Error(`Failed to create ${email}: ${error.message}`);
  return data.user;
}

async function main() {
  console.log('Seeding VeloGrow demo data...\n');

  // 1. Create auth users (trigger auto-creates a base profile row)
  const sellerUsers = [];
  for (const s of SELLERS) {
    const user = await getOrCreateUser({ email: s.email, username: s.username, entity_type: s.entity_type, role: 'seller' });
    sellerUsers.push({ ...s, id: user.id });
    console.log(`✓ Seller ready: ${s.username}`);
  }

  const buyerUsers = [];
  for (const b of BUYERS) {
    const user = await getOrCreateUser({ email: b.email, username: b.username, entity_type: b.entity_type, role: 'buyer' });
    buyerUsers.push({ ...b, id: user.id });
    console.log(`✓ Buyer ready: ${b.username}`);
  }

  // 2. Fill out profile details the trigger doesn't set
  for (const s of sellerUsers) {
    await supabase.from('profiles').update({
      organization_name: s.organization_name,
      first_name: s.first_name,
      last_name: s.last_name,
      seller_tier: s.seller_tier,
      completed_contracts_count: s.completed_contracts_count,
      credit_score: s.credit_score,
      phone_verified: true,
    }).eq('id', s.id);
  }
  for (const b of buyerUsers) {
    await supabase.from('profiles').update({
      organization_name: b.organization_name,
      first_name: b.first_name,
      last_name: b.last_name,
      phone_verified: true,
    }).eq('id', b.id);
  }
  console.log('\n✓ Profile details filled in.');

  // 3. Listings (from sellers)
  const listingsData = [
    { seller: sellerUsers[0], title: 'Premium Grade-A Maize', commodity_type: 'Maize', grade: 'A', quantity: 5000, unit: 'kg', price_per_unit: 950, packaging: '50kg bags', timeline: 'Ready now', region: sellerUsers[0].region },
    { seller: sellerUsers[0], title: 'Sun-dried Cassava Chips', commodity_type: 'Cassava', grade: 'B', quantity: 3000, unit: 'kg', price_per_unit: 420, packaging: 'Jute sacks', timeline: '3 days', region: sellerUsers[0].region },
    { seller: sellerUsers[1], title: 'Grade-A Sorghum', commodity_type: 'Sorghum', grade: 'A', quantity: 8000, unit: 'kg', price_per_unit: 610, packaging: '100kg bags', timeline: '1 week', region: sellerUsers[1].region },
    { seller: sellerUsers[1], title: 'Whole Soybeans', commodity_type: 'Soybeans', grade: 'A', quantity: 4000, unit: 'kg', price_per_unit: 780, packaging: '50kg bags', timeline: 'Ready now', region: sellerUsers[1].region },
    { seller: sellerUsers[2], title: 'Grade-B Groundnuts', commodity_type: 'Groundnuts', grade: 'B', quantity: 1500, unit: 'kg', price_per_unit: 890, packaging: '25kg sacks', timeline: '2 weeks', region: sellerUsers[2].region },
  ];
  const insertedListings = [];
  for (const l of listingsData) {
    const { data } = await supabase.from('listings').insert({
      seller_id: l.seller.id,
      title: l.title,
      commodity_type: l.commodity_type,
      grade: l.grade,
      quantity: l.quantity,
      unit: l.unit,
      price_per_unit: l.price_per_unit,
      packaging: l.packaging,
      timeline: l.timeline,
      region: l.region,
      status: 'active',
    }).select().single();
    if (data) insertedListings.push(data);
  }
  console.log(`✓ ${insertedListings.length} listings created.`);

  // 4. Demand tickets (from buyers)
  const demandData = [
    { buyer: buyerUsers[0], commodity_type: 'Maize', grade: 'A', quantity: 4500, unit: 'kg', target_price_per_unit: 920, timeline: 'Within 1 week', region: 'Lagos State', notes: 'Need consistent grade-A maize for institutional supply contract.' },
    { buyer: buyerUsers[1], commodity_type: 'Sorghum', grade: 'A', quantity: 6000, unit: 'kg', target_price_per_unit: 600, timeline: '2 weeks', region: 'Kaduna State', notes: 'Bulk purchase for milling — open to multiple sellers.' },
    { buyer: buyerUsers[2], commodity_type: 'Soybeans', grade: 'A', quantity: 3500, unit: 'kg', target_price_per_unit: null, timeline: 'Flexible', region: 'Rivers State', notes: 'Export-grade soybeans for processing — open to offers.' },
  ];
  const insertedDemands = [];
  for (const d of demandData) {
    const { data } = await supabase.from('demand_tickets').insert({
      buyer_id: d.buyer.id,
      commodity_type: d.commodity_type,
      grade: d.grade,
      quantity: d.quantity,
      unit: d.unit,
      target_price_per_unit: d.target_price_per_unit,
      timeline: d.timeline,
      region: d.region,
      notes: d.notes,
      status: 'open',
    }).select().single();
    if (data) insertedDemands.push(data);
  }
  console.log(`✓ ${insertedDemands.length} demand tickets created.`);

  // 5. RFQ quotes — two sellers competing on the Maize demand ticket
  if (insertedDemands[0]) {
    await supabase.from('demand_quotes').insert([
      { demand_ticket_id: insertedDemands[0].id, seller_id: sellerUsers[0].id, quantity_offered: 4500, unit: 'kg', price_per_unit: 915, message: 'Can deliver within 4 days, packaging included.' },
      { demand_ticket_id: insertedDemands[0].id, seller_id: sellerUsers[1].id, quantity_offered: 4000, unit: 'kg', price_per_unit: 905, message: 'Best price for partial fulfillment — 4 tons available now.' },
    ]);
    console.log('✓ 2 RFQ quotes submitted on the Maize demand ticket.');
  }

  // 6. Contracts spanning every stage of the lifecycle
  const contractsData = [
    { buyer: buyerUsers[0], seller: sellerUsers[0], title: 'Maize — 500kg (Negotiating)', commodity_type: 'Maize', grade: 'A', quantity: 500, unit: 'kg', unit_price: 950, status: 'negotiating' },
    { buyer: buyerUsers[1], seller: sellerUsers[1], title: 'Sorghum — 1000kg (Escrow Funded)', commodity_type: 'Sorghum', grade: 'A', quantity: 1000, unit: 'kg', unit_price: 610, status: 'funded' },
    { buyer: buyerUsers[2], seller: sellerUsers[0], title: 'Cassava Chips — 800kg (Dispatched)', commodity_type: 'Cassava', grade: 'B', quantity: 800, unit: 'kg', unit_price: 420, status: 'dispatched' },
    { buyer: buyerUsers[0], seller: sellerUsers[1], title: 'Soybeans — 600kg (Cleared)', commodity_type: 'Soybeans', grade: 'A', quantity: 600, unit: 'kg', unit_price: 780, status: 'cleared', clearedDaysAgo: 12 },
    { buyer: buyerUsers[1], seller: sellerUsers[0], title: 'Maize — 1200kg (Cleared)', commodity_type: 'Maize', grade: 'A', quantity: 1200, unit: 'kg', unit_price: 940, status: 'cleared', clearedDaysAgo: 40 },
    { buyer: buyerUsers[2], seller: sellerUsers[2], title: 'Groundnuts — 300kg (Disputed)', commodity_type: 'Groundnuts', grade: 'B', quantity: 300, unit: 'kg', unit_price: 890, status: 'disputed' },
  ];

  for (const c of contractsData) {
    const total = c.quantity * c.unit_price;
    const { data: contract } = await supabase.from('contracts').insert({
      buyer_id: c.buyer.id,
      seller_id: c.seller.id,
      title: c.title,
      commodity_type: c.commodity_type,
      grade: c.grade,
      quantity: c.quantity,
      unit: c.unit,
      unit_price: c.unit_price,
      total_amount: total,
      status: c.status,
      cleared_at: c.status === 'cleared' ? new Date(Date.now() - (c.clearedDaysAgo || 7) * 86400000).toISOString() : null,
      dispute_reason: c.status === 'disputed' ? 'Delivered quantity was short by approximately 15kg versus the agreed 300kg.' : null,
      dispute_status: c.status === 'disputed' ? 'open' : null,
      dispute_opened_at: c.status === 'disputed' ? new Date().toISOString() : null,
    }).select().single();

    if (!contract) continue;

    await supabase.from('contract_events').insert({
      contract_id: contract.id,
      actor_id: c.buyer.id,
      event_type: 'contract_created',
      to_status: 'negotiating',
      note: 'Contract created (demo seed)',
    });

    if (c.status !== 'negotiating') {
      await supabase.from('contract_events').insert({
        contract_id: contract.id,
        actor_id: c.buyer.id,
        event_type: 'escrow_funded',
        from_status: 'negotiating',
        to_status: 'funded',
        note: 'Escrow funded (demo seed)',
      });
    }
    if (['dispatched', 'delivered', 'inspection', 'cleared', 'disputed'].includes(c.status)) {
      await supabase.from('contract_events').insert({
        contract_id: contract.id,
        actor_id: c.seller.id,
        event_type: 'goods_dispatched',
        from_status: 'funded',
        to_status: 'dispatched',
        note: 'Goods dispatched (demo seed)',
      });
    }
    if (c.status === 'funded') {
      await supabase.from('messages').insert([
        { contract_id: contract.id, sender_id: c.buyer.id, body: 'Escrow is funded — when can you dispatch?' },
        { contract_id: contract.id, sender_id: c.seller.id, body: 'Loading the truck this afternoon, should arrive within 3 days.' },
        { contract_id: contract.id, sender_id: c.buyer.id, body: 'Perfect, please upload delivery proof once it arrives.' },
      ]);
    }
    if (c.status === 'cleared') {
      await supabase.from('contract_events').insert({
        contract_id: contract.id,
        actor_id: c.buyer.id,
        event_type: 'contract_cleared',
        from_status: 'inspection',
        to_status: 'cleared',
        note: 'Funds released to seller (demo seed)',
      });
      await supabase.from('credit_score_events').insert({
        user_id: c.seller.id,
        contract_id: contract.id,
        event_type: 'completed_contract',
        delta: 3,
        note: `Completed: ${c.title}`,
      });
    }
    if (c.status === 'disputed') {
      await supabase.from('contract_events').insert({
        contract_id: contract.id,
        actor_id: c.buyer.id,
        event_type: 'dispute_opened',
        from_status: 'inspection',
        to_status: 'disputed',
        note: 'Dispute opened over short delivery (demo seed)',
      });
    }
  }
  console.log(`✓ ${contractsData.length} contracts created across the full lifecycle.`);

  console.log('\nDone! Demo accounts (all use the same password):');
  console.log(`  Password: ${DEMO_PASSWORD}`);
  [...sellerUsers, ...buyerUsers].forEach((u) => console.log(`  - ${u.email}`));
}

main().catch((err) => {
  console.error('\nSeed script failed:', err.message);
  process.exit(1);
});
