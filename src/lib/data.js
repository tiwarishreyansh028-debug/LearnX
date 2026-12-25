import { supabase } from './supabase.js';

export async function getLearnXProfile(user) {
  if (!user || !supabase) return null;

  const [userResult, adminResult, studentResult] = await Promise.all([
    supabase.from('users').select('id,email,full_name').eq('id', user.id).maybeSingle(),
    supabase.from('administrators').select('user_id').eq('user_id', user.id).maybeSingle(),
    supabase.from('students').select('is_active').eq('user_id', user.id).maybeSingle(),
  ]);
  if (userResult.error) throw userResult.error;
  if (adminResult.error) throw adminResult.error;
  if (studentResult.error) throw studentResult.error;
  if (!userResult.data) return null;

  const role = adminResult.data ? 'admin' : studentResult.data ? 'student' : null;
  return {
    ...userResult.data,
    role,
    active: role === 'student' ? Boolean(studentResult.data?.is_active) : true,
  };
}

export function normalizeMaterial(row) {
  if (!row) return null;
  return {
    ...row,
    storage_path: row.file_path,
    file_size_bytes: row.file_size,
    is_published: row.status === 'published',
    topics: row.topic_id ? { id: row.topic_id, name: row.topic_name, unit_id: row.unit_id } : null,
    units: row.unit_id ? { id: row.unit_id, unit_number: row.unit_number, title: row.unit_title } : null,
    subjects: row.subject_id ? { id: row.subject_id, slug: row.subject_slug, name: row.subject_name, icon: row.subject_icon } : null,
  };
}

export async function listMaterials({ publishedOnly = false, subjectId, limit } = {}) {
  let query = supabase.from('material_catalog').select('*').order('created_at', { ascending: false });
  if (publishedOnly) query = query.eq('status', 'published');
  if (subjectId) query = query.eq('subject_id', subjectId);
  if (limit) query = query.limit(limit);
  const result = await query;
  return { ...result, data: result.data?.map(normalizeMaterial) || [] };
}

export async function getMaterial(id, { publishedOnly = false } = {}) {
  let query = supabase.from('material_catalog').select('*').eq('id', id);
  if (publishedOnly) query = query.eq('status', 'published');
  const result = await query.maybeSingle();
  return { ...result, data: normalizeMaterial(result.data) };
}

export function subjectSlug(name) {
  return name.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
