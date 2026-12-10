export type DocumentKind = 'file' | 'pdf';

export function documentUrl(kind: DocumentKind, id: string): string {
  return `/${kind}/?id=${encodeURIComponent(id)}`;
}
