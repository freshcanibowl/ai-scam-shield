export function redact(content) {
  return content
    .replace(/https?:\/\/[^\s<>"']+/gi, address => {
      try {
        const url = new URL(address);
        return url.protocol + '//' + url.host + (url.pathname === '/' ? '' : '/[path removed]');
      } catch {
        return '[address removed]';
      }
    })
    .replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi, '[email removed]')
    .replace(/(?:\+?\d[\d ().-]{6,}\d)/g, '[number removed]')
    .replace(/\b(otp|pin|verification code|password)\s*(?::|=|is)\s*\S+/gi, '$1: [value removed]');
}

export async function deepScan(mode, content) {
  const response = await fetch('./api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, content }),
    signal: AbortSignal.timeout(10000),
  });
  return response.ok ? response.json() : { status: 'unavailable' };
}
