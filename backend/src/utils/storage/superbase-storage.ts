import { supabase } from '../../config/supabase';
import { env } from '../../config/env';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

export interface UploadFileOptions {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  folder?: string;
}

export interface UploadResult {
  url: string;
  key: string;
}

export const uploadFile = async ({
  buffer,
  originalName,
  mimeType,
  folder = '',
}: UploadFileOptions): Promise<UploadResult> => {
  const bucket = env.supabaseStorageBucket;
  const extension = path.extname(originalName);
  const fileName = `${uuidv4()}${extension}`;
  const filePath = folder ? `${folder}/${fileName}` : fileName;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, buffer, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(`Supabase upload error: ${error.message}`);
  }

  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(filePath);

  return {
    url: urlData.publicUrl,
    key: filePath,
  };
};

export const deleteFile = async (key: string): Promise<void> => {
  const bucket = env.supabaseStorageBucket;
  const { error } = await supabase.storage
    .from(bucket)
    .remove([key]);

  if (error) {
    throw new Error(`Supabase delete error: ${error.message}`);
  }
};

export const getPublicUrl = (key: string): string => {
  const bucket = env.supabaseStorageBucket;
  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(key);
  return data.publicUrl;
};

export const getSignedUrl = async (key: string, expiresIn: number = 3600): Promise<string> => {
  const bucket = env.supabaseStorageBucket;
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(key, expiresIn);

  if (error) {
    throw new Error(`Supabase signed URL error: ${error.message}`);
  }

  return data.signedUrl;
};
