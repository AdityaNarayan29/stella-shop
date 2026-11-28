import type { MedusaContainer } from '@medusajs/framework/types';
import { uploadFilesWorkflow } from '@medusajs/medusa/core-flows';

export interface SvgFile {
  filename: string;
  svg: string;
}

/**
 * Uploads generated SVGs through the File Module (`file-local` in dev, S3 in production) and returns the URLs the
 * provider gives back, in input order. Image URLs are never built by hand (contracts/seed.md → Generated images).
 */
export async function uploadSvgs(container: MedusaContainer, files: readonly SvgFile[]): Promise<string[]> {
  if (files.length === 0) {
    return [];
  }
  const { result } = await uploadFilesWorkflow(container).run({
    input: {
      files: files.map((file) => ({
        filename: file.filename,
        mimeType: 'image/svg+xml',
        content: Buffer.from(file.svg, 'utf8').toString('base64'),
        access: 'public' as const,
      })),
    },
  });
  if (result.length !== files.length) {
    throw new Error(`seed: uploaded ${result.length} of ${files.length} images`);
  }
  return result.map((file) => file.url);
}
