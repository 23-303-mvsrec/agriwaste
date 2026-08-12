import { supabase } from '@/integrations/supabase/client';
import type { UserRole } from '@/contexts/AuthContext';

export interface SeedAccount {
  id?: string;
  name: string;
  role: UserRole;
  phone: string;
  village: string;
  landSize?: number;
  companyName?: string;
  industryType?: string;
  monthlyRequirement?: number;
  priceOfferedPerTon?: number;
  lat: number;
  lng: number;
  address: string;
}

export const SEED_ACCOUNTS: Record<string, SeedAccount> = {
  'farmer.tukkuguda@agriconnect.com': {
    id: '11111111-1111-4111-a111-111111111111',
    name: 'Ramesh Reddy',
    role: 'farmer',
    phone: '9848012345',
    village: 'Tukkuguda',
    landSize: 8.5,
    lat: 17.2088,
    lng: 78.4739,
    address: 'Main Road, Tukkuguda, Ranga Reddy, Telangana',
  },
  'farmer2.tukkuguda@agriconnect.com': {
    id: '22222222-2222-4222-a222-222222222222',
    name: 'Srinivas Rao',
    role: 'farmer',
    phone: '9848054321',
    village: 'Tukkuguda',
    landSize: 12.0,
    lat: 17.2105,
    lng: 78.4780,
    address: 'Near Bus Stand, Tukkuguda, Ranga Reddy, Telangana',
  },
  'panchayat.tukkuguda@agriconnect.com': {
    id: '33333333-3333-4333-a333-333333333333',
    name: 'Tukkuguda Gram Panchayat',
    role: 'panchayat',
    phone: '04024001122',
    village: 'Tukkuguda',
    lat: 17.2095,
    lng: 78.4750,
    address: 'Gram Panchayat Office, Tukkuguda, Telangana',
  },
  'ngo.greenearth@agriconnect.com': {
    id: '44444444-4444-4444-a444-444444444444',
    name: 'Green Earth Telangana Foundation',
    role: 'ngo',
    phone: '04023004455',
    village: 'Tukkuguda',
    lat: 17.2150,
    lng: 78.4800,
    address: 'Green Earth Office, Maheshwaram Road, Tukkuguda',
  },
  'industry.bioenergy@agriconnect.com': {
    id: '55555555-5555-4555-a555-555555555555',
    name: 'Ranga Reddy BioPower Pvt Ltd',
    role: 'industry',
    phone: '04025008899',
    village: 'Tukkuguda',
    companyName: 'Ranga Reddy BioPower Pvt Ltd',
    industryType: 'Power Plant',
    monthlyRequirement: 250,
    priceOfferedPerTon: 2200,
    lat: 17.2200,
    lng: 78.4900,
    address: 'Industrial Park, Fab City Road, Tukkuguda, Telangana',
  },
  'admin@agriconnect.com': {
    id: '66666666-6666-4666-a666-666666666666',
    name: 'System Administrator',
    role: 'admin',
    phone: '04020000000',
    village: 'Hyderabad',
    lat: 17.3850,
    lng: 78.4867,
    address: 'AgriConnect HQ, Hyderabad, Telangana',
  },
};

export async function provisionSeedUserData(userId: string, email: string) {
  const seedInfo = SEED_ACCOUNTS[email.toLowerCase()];
  if (!seedInfo) return;

  // 1. Profile update
  await supabase.from('profiles').upsert({
    user_id: userId,
    name: seedInfo.name,
    email: email,
    phone: seedInfo.phone,
    village: seedInfo.village,
    land_size: seedInfo.landSize || null,
    lat: seedInfo.lat,
    lng: seedInfo.lng,
    address: seedInfo.address,
    approved: true,
  }, { onConflict: 'user_id' });

  // 2. User role update
  await supabase.from('user_roles').upsert({
    user_id: userId,
    role: seedInfo.role,
  }, { onConflict: 'user_id' });

  // 3. Industry details if industry
  if (seedInfo.role === 'industry' && seedInfo.companyName) {
    await supabase.from('profiles').update({
      company_name: seedInfo.companyName,
      industry_type: seedInfo.industryType || 'Power Plant',
      monthly_requirement: seedInfo.monthlyRequirement || 250,
      price_offered_per_ton: seedInfo.priceOfferedPerTon || 2200,
      lat: seedInfo.lat,
      lng: seedInfo.lng,
      address: seedInfo.address,
    }).eq('user_id', userId);
  }

  // 4. Ensure operational seed data for Tukkuguda ecosystem exists in DB
  await seedTukkugudaOperationalData(userId, seedInfo.role);
}

export async function seedTukkugudaOperationalData(userId: string, role: UserRole) {
  try {
    // Check if Tukkuguda collection drives exist
    const { count: driveCount } = await supabase.from('panchayat_collection_drives').select('*', { count: 'exact', head: true });
    if (driveCount === 0 || driveCount === null) {
      await supabase.from('panchayat_collection_drives').insert([
        {
          panchayat_id: userId,
          name: 'Tukkuguda Paddy Stubble Pickup Drive',
          village: 'Tukkuguda',
          target_tons: 100,
          collected_tons: 20,
          status: 'active',
          notes: 'Cluster collection point set up near Gram Panchayat warehouse.',
        },
      ]);
    }

    // Check if Tukkuguda awareness programs exist
    const { count: progCount } = await supabase.from('panchayat_awareness_programs').select('*', { count: 'exact', head: true });
    if (progCount === 0 || progCount === null) {
      await supabase.from('panchayat_awareness_programs').insert([
        {
          panchayat_id: userId,
          title: 'Zero-Burning & Bio-Ethanol Value Chain Workshop',
          village: 'Tukkuguda',
          attendees: 85,
          status: 'completed',
          notes: 'Educated 85 local farmers on stubble selling benefits vs burning fines.',
        },
      ]);
    }

    // Check if burning incidents exist
    const { count: incCount } = await supabase.from('burning_incidents').select('*', { count: 'exact', head: true });
    if (incCount === 0 || incCount === null) {
      await supabase.from('burning_incidents').insert([
        {
          panchayat_id: userId,
          village: 'Tukkuguda',
          severity: 'medium',
          incident_date: new Date().toISOString().slice(0, 10),
          status: 'resolved',
          notes: 'Early burning report near Ward 4 resolved by Panchayat squad.',
        },
      ]);
    }

    // Check if NGO campaigns exist
    const { count: campCount } = await supabase.from('ngo_campaigns').select('*', { count: 'exact', head: true });
    if (campCount === 0 || campCount === null) {
      await supabase.from('ngo_campaigns').insert([
        {
          ngo_id: userId,
          name: 'Tukkuguda Clean Air & Stubble Diversion Drive',
          description: 'Mobilizing farmers in Tukkuguda to eliminate field burning and trade residue.',
          target_villages: ['Tukkuguda'],
          target_farmers: 40,
          target_tons: 150,
          status: 'active',
        },
      ]);
    }

    // Check if residue listings exist
    const { count: listCount } = await supabase.from('residue_listings').select('*', { count: 'exact', head: true });
    if (listCount === 0 || listCount === null) {
      if (role === 'farmer') {
        await supabase.from('residue_listings').insert([
          {
            farmer_id: userId,
            crop_type: 'Paddy',
            quantity: 35,
            moisture_level: 11.5,
            quality_grade: 'A',
            ai_confidence: 96,
            base_price_per_ton: 2000,
            adjusted_price_per_ton: 2150,
            total_value: 35 * 2150,
            lat: 17.2088,
            lng: 78.4739,
            address: 'Tukkuguda North Fields, Telangana',
            status: 'available',
          },
          {
            farmer_id: userId,
            crop_type: 'Wheat',
            quantity: 50,
            moisture_level: 14,
            quality_grade: 'B',
            ai_confidence: 91,
            base_price_per_ton: 1850,
            adjusted_price_per_ton: 1950,
            total_value: 50 * 1950,
            lat: 17.2105,
            lng: 78.4780,
            address: 'Tukkuguda East Farm, Telangana',
            status: 'available',
          },
        ]);
      }
    }

    // Seed notifications if none exist
    const { count: notifCount } = await supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('user_id', userId);
    if (notifCount === 0 || notifCount === null) {
      await supabase.from('notifications').insert([
        {
          user_id: userId,
          message: 'Welcome to AgriConnect Tukkuguda Ecosystem! Your account and operational data are active.',
          type: 'info',
        },
      ]);
    }
  } catch (err) {
    console.warn('Seed operational data info:', err);
  }
}
