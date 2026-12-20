import { config } from './config.ts';
import { hashPassword } from './security.ts';
import { db, DEFAULT_PRODUCTS, initDatabase } from './store.ts';

async function seed() {
  const mode = await initDatabase();
  console.log(`[Seed] Connected using ${mode} storage.`);

  const existingProducts = await db.listProducts(true);
  if (existingProducts.length === 0) {
    for (const prod of DEFAULT_PRODUCTS) {
      await db.createProduct({
        name: prod.name,
        description: prod.description,
        priceInr: prod.priceInr,
        piecesPerPack: prod.piecesPerPack,
        category: prod.category,
        imageUrl: prod.imageUrl,
        visualKey: prod.visualKey,
        available: prod.available,
        chocolateOptions: prod.chocolateOptions,
        featured: prod.featured,
        archived: false,
        tastingNotes: prod.tastingNotes,
        allergens: prod.allergens,
        shelfLife: prod.shelfLife,
      });
    }
    console.log(`[Seed] Seeded ${DEFAULT_PRODUCTS.length} original CacaoBloom products.`);
  } else {
    console.log(`[Seed] Products already exist (${existingProducts.length}). Skipping product seed.`);
  }

  if (config.envAdminEmail && config.envAdminPassword) {
    const existingAdmin = await db.getClaimedAdmin();
    if (!existingAdmin) {
      const hash = await hashPassword(config.envAdminPassword);
      await db.claimAdminAccount(config.envAdminEmail, hash, 'CacaoBloom Owner');
      console.log(`[Seed] Initialized owner account for ${config.envAdminEmail}.`);
    } else {
      console.log('[Seed] Owner account already exists.');
    }
  } else {
    console.log(
      '[Seed] ADMIN_EMAIL / ADMIN_PASSWORD not set. You can either set them in .env or claim the owner password directly on the /admin portal.'
    );
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
