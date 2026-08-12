import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import LocationPicker from '@/components/LocationPicker';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { calculateDistance } from '@/data/mockData';
import { Loader2, MapPin, ShoppingCart, SlidersHorizontal, Wheat } from 'lucide-react';

type Listing = { id: string; crop_type: string; quantity: number; lat: number | null; lng: number | null; address: string | null; status: string; adjusted_price_per_ton: number; created_at: string };

const generalizedLocation = (address: string | null) => {
  if (!address) return 'Location not specified';
  const parts = address.split(',').map(part => part.trim()).filter(Boolean);
  return parts.slice(Math.max(0, parts.length - 2)).join(', ') || 'Location not specified';
};

const IndustryBiomassMap = () => {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [industryProfile, setIndustryProfile] = useState<{ lat: number | null; lng: number | null } | null>(null);
  const [selected, setSelected] = useState<Listing | null>(null);
  const [crop, setCrop] = useState('all');
  const [minimumQuantity, setMinimumQuantity] = useState('');
  const [maximumQuantity, setMaximumQuantity] = useState('');
  const [maxDistance, setMaxDistance] = useState('all');
  const [status, setStatus] = useState('available');
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const [listingResult, profileResult] = await Promise.all([
        supabase.from('residue_listings').select('id, crop_type, quantity, lat, lng, address, status, adjusted_price_per_ton, created_at').eq('status', 'available').order('created_at', { ascending: false }),
        supabase.from('profiles').select('lat, lng').eq('user_id', user.id).maybeSingle(),
      ]);
      setListings((listingResult.data || []) as Listing[]);
      setIndustryProfile(profileResult.data);
    } catch (e) {
      console.warn('Biomass map fetch info:', e);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const cropTypes = Array.from(new Set(listings.map(listing => listing.crop_type))).sort();
  const filtered = useMemo(() => listings.filter(listing => {
    const distance = industryProfile?.lat != null && industryProfile.lng != null && listing.lat != null && listing.lng != null
      ? calculateDistance(Number(industryProfile.lat), Number(industryProfile.lng), Number(listing.lat), Number(listing.lng))
      : null;
    return (crop === 'all' || listing.crop_type === crop)
      && (status === 'all' || listing.status === status)
      && (!minimumQuantity || Number(listing.quantity) >= Number(minimumQuantity))
      && (!maximumQuantity || Number(listing.quantity) <= Number(maximumQuantity))
      && (maxDistance === 'all' || (distance !== null && distance <= Number(maxDistance)));
  }), [crop, industryProfile, listings, maxDistance, minimumQuantity, maximumQuantity, status]);

  const markers = filtered.filter(listing => listing.lat != null && listing.lng != null).map(listing => ({
    id: listing.id,
    lat: Number(listing.lat),
    lng: Number(listing.lng),
    title: `${listing.crop_type} · ${Number(listing.quantity)} tons`,
    details: `${generalizedLocation(listing.address)} · Available`,
  }));

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></DashboardLayout>;

  return <DashboardLayout><div className="space-y-6">
    <div><h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Biomass map</h1><p className="text-sm text-muted-foreground mt-1">Discover available residue sources without exposing farmer identities.</p></div>
    <div className="rounded-2xl border border-border/50 bg-card/60 p-4"><div className="mb-3 flex items-center gap-2 text-sm font-semibold"><SlidersHorizontal className="w-4 h-4 text-primary" /> Map filters</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><select value={crop} onChange={event => setCrop(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="all">All residue types</option>{cropTypes.map(type => <option key={type}>{type}</option>)}</select><input type="number" min="0" value={minimumQuantity} onChange={event => setMinimumQuantity(event.target.value)} placeholder="Minimum tons" className="h-10 rounded-md border border-input bg-background px-3 text-sm" /><input type="number" min="0" value={maximumQuantity} onChange={event => setMaximumQuantity(event.target.value)} placeholder="Maximum tons" className="h-10 rounded-md border border-input bg-background px-3 text-sm" /><select value={maxDistance} onChange={event => setMaxDistance(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="all">Any distance</option><option value="10">Within 10 km</option><option value="25">Within 25 km</option><option value="50">Within 50 km</option></select><select value={status} onChange={event => setStatus(event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="available">Available</option><option value="all">All visible statuses</option></select></div></div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="rounded-2xl border border-border/50 bg-card/60 p-3"><LocationPicker readOnly compact={false} lat={industryProfile?.lat || undefined} lng={industryProfile?.lng || undefined} markers={markers} onLocationChange={() => undefined} onMarkerClick={marker => setSelected(filtered.find(listing => listing.id === marker.id) || null)} /></div><div className="rounded-2xl border border-border/50 bg-card/60 p-5"><h2 className="font-semibold mb-4">Available sources</h2><p className="text-sm text-muted-foreground mb-4">{filtered.length} listing{filtered.length === 1 ? '' : 's'} match the filters.</p>{selected ? <div className="space-y-3"><Wheat className="w-8 h-8 text-primary" /><h3 className="font-semibold">{selected.crop_type}</h3><p className="text-sm"><strong>{Number(selected.quantity)} tons</strong> estimated quantity</p><p className="text-sm flex gap-1"><MapPin className="w-4 h-4 text-primary" />{generalizedLocation(selected.address)}</p><p className="text-sm text-success">Availability: {selected.status}</p><p className="text-sm text-muted-foreground">₹{Number(selected.adjusted_price_per_ton).toLocaleString()}/ton</p><Link to="/industry/browse" className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground"><ShoppingCart className="w-4 h-4" /> Open collection request</Link></div> : <p className="text-sm text-muted-foreground">Select a marker to view procurement details.</p>}</div></div>
  </div></DashboardLayout>;
};

export default IndustryBiomassMap;
