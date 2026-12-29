import { decode } from 'base64-arraybuffer';
import * as FileSystem from 'expo-file-system/legacy';
import { COMPLAINT_IMAGE_BUCKET } from '../constants';
import { supabase } from '../supabase';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintHistory,
  ComplaintStatus,
} from '../types';

const COMPLAINT_SELECT =
  '*, societies(id, name), reporter:profiles!complaints_reporter_id_fkey(id, display_name), assignee:profiles!complaints_assigned_to_fkey(id, display_name)';

const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'water',
  'plumbing',
  'drainage',
  'electricity',
  'cleanliness',
  'security',
  'parking',
  'noise',
  'other',
];

export function isComplaintCategory(value: string): value is ComplaintCategory {
  return COMPLAINT_CATEGORIES.includes(value as ComplaintCategory);
}

export async function createComplaint(input: {
  societyId: string;
  reporterId: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  imagePath?: string | null;
}): Promise<Complaint> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (title.length < 3) throw new Error('Title must be at least 3 characters');
  if (description.length < 10) throw new Error('Description must be at least 10 characters');
  if (!isComplaintCategory(input.category)) throw new Error('Choose a complaint category');

  const { data, error } = await supabase
    .from('complaints')
    .insert({
      society_id: input.societyId,
      reporter_id: input.reporterId,
      title,
      description,
      category: input.category,
      image_path: input.imagePath ?? null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as Complaint;
}

async function readComplaintImageBytes(uri: string, base64?: string | null): Promise<ArrayBuffer> {
  if (base64) return decode(base64);

  try {
    const response = await fetch(uri);
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 0) return buffer;
  } catch {
    // Native file URIs can fail fetch; fall back to FileSystem.
  }

  const encoded = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return decode(encoded);
}

export async function uploadComplaintImage(input: {
  societyId: string;
  userId: string;
  uri: string;
  mimeType?: string;
  base64?: string | null;
}): Promise<string> {
  const mimeType = input.mimeType ?? 'image/jpeg';
  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const path = `${input.societyId}/${input.userId}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}.${ext}`;

  const bytes = await readComplaintImageBytes(input.uri, input.base64);
  const { error } = await supabase.storage
    .from(COMPLAINT_IMAGE_BUCKET)
    .upload(path, bytes, { contentType: mimeType, upsert: false });

  if (error) throw error;
  return path;
}

export async function fetchComplaints(filters: {
  societyId?: string;
  status?: ComplaintStatus;
  category?: ComplaintCategory;
  reporterId?: string;
} = {}): Promise<Complaint[]> {
  let query = supabase
    .from('complaints')
    .select(COMPLAINT_SELECT)
    .order('created_at', { ascending: false });

  if (filters.societyId) query = query.eq('society_id', filters.societyId);
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.category) query = query.eq('category', filters.category);
  if (filters.reporterId) query = query.eq('reporter_id', filters.reporterId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Complaint[];
}

export async function fetchComplaintById(id: string): Promise<Complaint | null> {
  const { data, error } = await supabase
    .from('complaints')
    .select(COMPLAINT_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return (data as Complaint | null) ?? null;
}

export async function fetchComplaintHistory(complaintId: string): Promise<ComplaintHistory[]> {
  const { data, error } = await supabase
    .from('complaint_history')
    .select('*')
    .eq('complaint_id', complaintId)
    .order('changed_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ComplaintHistory[];
}

export async function getComplaintImageUrl(path: string): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(COMPLAINT_IMAGE_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data?.signedUrl ?? null;
}
