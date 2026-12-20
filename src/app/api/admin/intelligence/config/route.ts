import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function GET() {
  try {
    await assertAdmin();
    const { data, error } = await supabaseAdmin
      .from('sports_intelligence_config')
      .select('*')
      .eq('id', 1)
      .single();
    if (error) throw error;
    return NextResponse.json({ config: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}

export async function PATCH(req: Request) {
  try {
    await assertAdmin();
    const body = await req.json();
    const allowed = ['gemini_model', 'batch_size', 'batch_delay_ms', 'polling_interval_ms', 'auto_analysis', 'auto_feeder'];
    const update: Record<string, any> = {};
    for (const key of allowed) {
      if (key in body) update[key] = body[key];
    }
    update.updated_at = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .from('sports_intelligence_config')
      .update(update)
      .eq('id', 1)
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ success: true, config: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
