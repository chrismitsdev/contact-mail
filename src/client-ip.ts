/** The visitor's IP address from the request headers (Vercel sets
 * x-forwarded-for), or 'unknown' */
export function clientIp(headers: Pick<Headers, 'get'>): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    'unknown'
  )
}
