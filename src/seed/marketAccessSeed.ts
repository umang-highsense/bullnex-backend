import { MarketAccess } from "../models/marketaccess";

export async function seedMarketAccess() {
  try {
    // Check if data already exists
    const existingCount = await MarketAccess.count();
    if (existingCount > 0) {
      console.log('Market Access data already exists - skipping seed');
      return;
    }

    await MarketAccess.bulkCreate([
      { name: 'NSE', description: 'National Stock Exchange' },
      { name: 'MCX', description: 'Multi Commodity Exchange' },
      { name: 'NOPT', description: 'NSE Options' },
      { name: 'MOPT', description: 'MCX Options' },
      { name: 'NCDS', description: 'Non-Convertible Debentures' },
      { name: 'FOREX', description: 'Foreign Exchange Market' },
      { name: 'COMEX', description: 'Commodity Exchange (US)' },
      { name: 'GLOBAL', description: 'Global Markets' }

    ]);
    console.log('Market Access data seeded successfully');
  } catch (error) {
    console.error('Error seeding Market Access data:', error);
    throw error; // Re-throw to handle in the calling function
  }
}