export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Daftar nama model tambahan dari env EXTRA_MODELS (dipisah koma). Hanya nama, tanpa URL atau key.
export async function GET() {
  const models = (process.env.EXTRA_MODELS || '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 60);
  return Response.json({ models });
}
