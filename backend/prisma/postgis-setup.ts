import dotenv from 'dotenv';
dotenv.config();

import prisma from '../src/config/database';

async function setupPostgis(): Promise<void> {
  console.log('🌍 Setting up PostGIS location geometry & spatial indexes...');

  // Ensure PostGIS extension
  await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS postgis;`);
  console.log('✅ PostGIS extension confirmed');

  // Add location geometry column
  await prisma.$executeRawUnsafe(`
    ALTER TABLE waste_reports 
    ADD COLUMN IF NOT EXISTS location geometry(Point, 4326);
  `);
  console.log('✅ location geometry(Point, 4326) column ready');

  // Create GiST spatial index
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_waste_reports_location 
    ON waste_reports USING GIST (location);
  `);
  console.log('✅ GiST spatial index created on waste_reports(location)');

  // Backfill location from existing latitude/longitude
  await prisma.$executeRawUnsafe(`
    UPDATE waste_reports 
    SET location = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326) 
    WHERE location IS NULL AND latitude IS NOT NULL AND longitude IS NOT NULL;
  `);
  console.log('✅ Backfilled location points for all existing waste reports');

  // Verify
  const sample = await prisma.$queryRawUnsafe<Array<{ id: string; geom: string }>>(`
    SELECT id, ST_AsText(location) as geom FROM waste_reports LIMIT 5;
  `);
  console.log('📍 Sample geometry points:', sample);
}

setupPostgis()
  .then(async () => {
    await prisma.$disconnect();
    console.log('🎉 PostGIS setup completed successfully!');
    process.exit(0);
  })
  .catch(async (e) => {
    console.error('❌ PostGIS setup error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
