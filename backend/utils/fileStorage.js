const { randomUUID } = require('crypto');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');
const config = require('../config');

let supabase;

function isValidFileContent(file) {
  const buffer = file.buffer;
  if (file.mimetype === 'image/jpeg')
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (file.mimetype === 'image/png')
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (file.mimetype === 'image/webp')
    return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (file.mimetype === 'application/pdf') return buffer.toString('ascii', 0, 5) === '%PDF-';
  return false;
}

function getSupabase() {
  if (!config.supabaseUrl || !config.supabaseSecretKey) {
    throw new Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in the backend environment.');
  }

  if (!supabase) {
    supabase = createClient(config.supabaseUrl, config.supabaseSecretKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
    });
  }

  return supabase;
}

async function uploadFile(bucket, file) {
  if (!file?.buffer) throw new Error('The uploaded file is missing.');
  if (!isValidFileContent(file)) {
    const error = new Error('The uploaded file content does not match its file type.');
    error.status = 400;
    throw error;
  }

  const filePath = `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
  const storage = getSupabase().storage.from(bucket);
  const { data, error } = await storage.upload(filePath, file.buffer, {
    contentType: file.mimetype,
    cacheControl: bucket === 'resumes' ? '0' : '3600',
    upsert: false
  });

  if (error) throw new Error(`Supabase upload failed: ${error.message}`);

  return {
    path: data.path,
    publicUrl: bucket === 'resumes' ? undefined : storage.getPublicUrl(data.path).data.publicUrl
  };
}

async function removeFile(bucket, filePath) {
  if (!filePath) return;
  const { error } = await getSupabase().storage.from(bucket).remove([filePath]);
  if (error) throw new Error(`Supabase file cleanup failed: ${error.message}`);
}

function getPublicFilePath(bucket, publicUrl) {
  if (!publicUrl || !config.supabaseUrl) return null;

  try {
    const url = new URL(publicUrl);
    if (url.origin !== new URL(config.supabaseUrl).origin) return null;
    const marker = `/storage/v1/object/public/${bucket}/`;
    const markerIndex = url.pathname.indexOf(marker);
    if (markerIndex < 0) return null;
    return decodeURIComponent(url.pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
}

function getResumeFilePath(reference) {
  const match = String(reference || '').match(
    /^\/api\/files\/resume\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.pdf)$/i
  );
  return match ? match[1] : null;
}

async function createResumeSignedUrl(filePath) {
  const { data, error } = await getSupabase()
    .storage.from('resumes')
    .createSignedUrl(filePath, 300);
  if (error) throw new Error(`Could not create a private resume link: ${error.message}`);
  return data.signedUrl;
}

module.exports = {
  uploadFile,
  removeFile,
  getPublicFilePath,
  getResumeFilePath,
  createResumeSignedUrl
};
