export function getImageSrc(image) {
  if (!image) return '/images/default.png';
  if (typeof image !== 'string') return '/images/default.png';
  if (image.startsWith('http') || image.startsWith('/')) return image;
  return `/images/${image}`;
}
