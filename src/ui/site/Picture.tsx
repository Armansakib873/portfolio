/** <img> for content media: base-aware src, reserved size, lazy by default. */
import { withBase } from '../../app/routes';
import type { Media } from '../../content/schema';

interface Props {
  media: Media;
  className?: string;
  eager?: boolean;
}

export function Picture({ media, className, eager }: Props) {
  return (
    <img
      src={withBase(media.src)}
      alt={media.alt}
      width={media.width ?? 1600}
      height={media.height ?? 900}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  );
}
