import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface SaveImageInput {
  buffer: Buffer;
  filename: string;
  contentType: string;
}

export interface SaveImageResult {
  imageUrl: string;
  driver: 'local' | 'supabase' | 'inline';
}

export interface StorageProvider {
  save(input: SaveImageInput): Promise<SaveImageResult>;
}

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'organic');

class LocalStorageAdapter implements StorageProvider {
  async save(input: SaveImageInput): Promise<SaveImageResult> {
    await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
    const safeName = path.basename(input.filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const targetPath = path.join(LOCAL_UPLOAD_DIR, safeName);
    await writeFile(targetPath, input.buffer);
    return {
      imageUrl: `/api/uploads/organic/${safeName}`,
      driver: 'local',
    };
  }
}

class SupabaseStorageAdapter implements StorageProvider {
  private readonly url: string;
  private readonly serviceKey: string;
  private readonly bucket: string;

  constructor(url: string, serviceKey: string, bucket: string) {
    this.url = url.replace(/\/+$/, '');
    this.serviceKey = serviceKey;
    this.bucket = bucket;
  }

  async save(input: SaveImageInput): Promise<SaveImageResult> {
    const safeName = path.basename(input.filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `organic/${safeName}`;
    const uploadEndpoint = `${this.url}/storage/v1/object/${this.bucket}/${objectPath}`;

    const res = await fetch(uploadEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.serviceKey}`,
        apikey: this.serviceKey,
        'Content-Type': input.contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(input.buffer),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Supabase storage upload gagal (${res.status}): ${detail}`);
    }

    return {
      imageUrl: `${this.url}/storage/v1/object/public/${this.bucket}/${objectPath}`,
      driver: 'supabase',
    };
  }
}

class InlineDataUrlStorageAdapter implements StorageProvider {
  async save(input: SaveImageInput): Promise<SaveImageResult> {
    const base64 = input.buffer.toString('base64');
    return {
      imageUrl: `data:${input.contentType};base64,${base64}`,
      driver: 'inline',
    };
  }
}

export function getStorageAdapter(): StorageProvider {
  const driver = (process.env.STORAGE_DRIVER ?? 'local').toLowerCase();
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'organic-proofs';

  if (driver === 'supabase' && supabaseUrl && supabaseKey) {
    return new SupabaseStorageAdapter(supabaseUrl, supabaseKey, bucket);
  }
  if (process.env.VERCEL === '1' || driver === 'inline') {
    return new InlineDataUrlStorageAdapter();
  }
  return new LocalStorageAdapter();
}
