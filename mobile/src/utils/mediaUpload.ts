const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
};

export function buildImageFilePart(uri: string, fallbackPrefix = 'photo') {
  const cleanUri = uri.split('?')[0];
  const rawName = cleanUri.split('/').pop() || `${fallbackPrefix}.jpg`;
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(rawName);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const safeExt = MIME_BY_EXT[ext] ? ext : 'jpg';
  const name = extMatch ? `${rawName.replace(/\.[^.]+$/, '')}.${safeExt}` : `${fallbackPrefix}.${safeExt}`;

  return {
    uri,
    name,
    type: MIME_BY_EXT[safeExt] || 'image/jpeg',
  };
}
