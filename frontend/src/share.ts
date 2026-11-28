// Share links: the whole build in the URL hash (#b=…), deflated and base64url-encoded; no server needed.
import type { BuildState } from './types';

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export async function shareUrl(b: BuildState): Promise<string> {
  const z = new Blob([JSON.stringify(b)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return location.origin + location.pathname + '#b=' + b64(new Uint8Array(await new Response(z).arrayBuffer()));
}

/** the build from a #b=… hash, unchecked (the caller sanitizes it); null when there is none */
export async function sharedBuild(): Promise<unknown> {
  const code = location.hash.match(/^#b=([\w-]+)/)?.[1];
  if (!code) return null;
  const z = new Blob([unb64(code)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return JSON.parse(await new Response(z).text());
}
