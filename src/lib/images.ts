import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

const images = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/uploads/**/*.{jpg,jpeg,png,webp}',
  { eager: true },
);

export function sourceImage(path: string) {
  const image = images[path.replace('/wp-content/uploads/', '../assets/uploads/')];
  if (!image) throw new Error(`Missing source image: ${path}`);
  return image.default;
}

// Imported HTML still goes through Astro's build-time image service.
export async function optimizeContentImages(html: string) {
  const replacements = await Promise.all(
    [...html.matchAll(/<img\b[^>]*>/g)].map(async ([tag]) => {
      const path = tag.match(/\bsrc="([^"]+)"/)?.[1];
      if (!path?.startsWith('/wp-content/uploads/') || !/\.(jpe?g|png|webp)$/i.test(path))
        return [tag, tag];
      const src = sourceImage(path);
      const eager = tag.includes('loading="eager"');
      const width = Math.min(src.width, 1920);
      const sizes = eager ? '100vw' : '(min-width: 992px) 50vw, 100vw';
      const image = await getImage({
        src,
        width,
        widths: [320, 640, 960, 1280, width],
        sizes,
        format: 'webp',
      });
      const displayWidth = tag.match(/\bwidth="([^"]+)"/)?.[1] ?? image.attributes.width;
      const displayHeight = tag.match(/\bheight="([^"]+)"/)?.[1] ?? image.attributes.height;
      const clean = tag
        .replace(/\s+(?:src|srcset|sizes|width|height|loading|decoding)="[^"]*"/g, '')
        .replace(/\s*\/?>$/, '');
      return [
        tag,
        `${clean} src="${image.src}" srcset="${image.srcSet.attribute}" sizes="${sizes}" width="${displayWidth}" height="${displayHeight}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`,
      ];
    }),
  );
  for (const [before, after] of replacements) html = html.replace(before, after);
  // Backgrounds have no srcset; use a capped, hashed WebP instead of shipping the original.
  const paths = new Set(
    [...html.matchAll(/url\(['"]?(\/wp-content\/uploads\/[^'"\s)]+)/g)].map((match) => match[1]),
  );
  for (const path of paths) {
    const src = sourceImage(path);
    const image = await getImage({ src, width: Math.min(src.width, 1920), format: 'webp' });
    html = html.replaceAll(path, image.src);
  }
  return html;
}
