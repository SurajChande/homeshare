import { supabase } from '../supabase';
import type { Membership, MembershipStatus, Society } from '../types';

const MEMBERSHIP_SELECT = '*, societies(id, name, city, ward), profiles(display_name)';

export async function fetchSocieties(): Promise<Society[]> {
  const { data, error } = await supabase
    .from('societies')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Society[];
}

export async function fetchSociety(societyId: string): Promise<Society | null> {
  const { data, error } = await supabase
    .from('societies')
    .select('*')
    .eq('id', societyId)
    .maybeSingle();
  if (error) throw error;
  return (data as Society | null) ?? null;
}

export async function createSociety(input: {
  name: string;
  ward?: string;
  city?: string;
}): Promise<Society> {
  const name = input.name.trim();
  if (!name) throw new Error('Society name is required');

  const { data, error } = await supabase
    .from('societies')
    .insert({
      name,
      ward: input.ward?.trim() || null,
      city: input.city?.trim() || 'Pune',
    })
    .select()
    .single();
  if (error) throw error;
  return data as Society;
}

export async function fetchMyMemberships(userId: string): Promise<Membership[]> {
  const { data, error } = await supabase
    .from('memberships')
    .select(MEMBERSHIP_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Membership[];
}

export async function fetchMembershipForSociety(
  userId: string,
  societyId: string
): Promise<Membership | null> {
  const { data, error } = await supabase
    .from('memberships')
    .select(MEMBERSHIP_SELECT)
    .eq('user_id', userId)
    .eq('society_id', societyId)
    .maybeSingle();
  if (error) throw error;
  return (data as Membership | null) ?? null;
}

export async function requestToJoin(input: {
  userId: string;
  societyId: string;
  flat: string;
}): Promise<Membership> {
  const flat = input.flat.trim();
  if (!flat) throw new Error('Flat is required');

  const { data, error } = await supabase
    .from('memberships')
    .insert({
      society_id: input.societyId,
      user_id: input.userId,
      flat,
      role: 'resident',
      status: 'pending',
    })
    .select(MEMBERSHIP_SELECT)
    .single();
  if (error) throw error;
  return data as Membership;
}

export async function leaveSociety(membershipId: string): Promise<void> {
  const { error } = await supabase.from('memberships').delete().eq('id', membershipId);
  if (error) throw error;
}

export async function fetchPendingMemberships(): Promise<Membership[]> {
  const { data, error } = await supabase
    .from('memberships')
    .select(MEMBERSHIP_SELECT)
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as Membership[];
}

export async function reviewMembership(
  membershipId: string,
  status: Extract<MembershipStatus, 'verified' | 'rejected'>
): Promise<Membership> {
  const { data, error } = await supabase
    .from('memberships')
    .update({ status })
    .eq('id', membershipId)
    .select(MEMBERSHIP_SELECT)
    .single();
  if (error) throw error;
  return data as Membership;
}

export function canReviewJoins(memberships: Membership[], isAdmin: boolean): boolean {
  if (isAdmin) return true;
  return memberships.some(
    (membership) => membership.role === 'committee' && membership.status === 'verified'
  );
}
