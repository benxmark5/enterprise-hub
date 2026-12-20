import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { assertAdmin } from '@/lib/auth/assert-admin';

export async function POST(req: Request) {
  try {
    await assertAdmin();
    const { action } = await req.json();

    if (!['start', 'pause', 'stop'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const status = action === 'start' ? 'running' : action === 'pause' ? 'paused' : 'stopped';

    const { error } = await supabaseAdmin
      .from('sports_engine_settings')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', (await supabaseAdmin.from('sports_engine_settings').select('id').single()).data?.id);

    if (error) throw error;

    await supabaseAdmin.from('sports_automation_logs').insert({
      job_type: 'engine_control',
      status: 'success',
      message: `Engine status changed to ${status.toUpperCase()} by admin.`
    });

    return NextResponse.json({ success: true, status });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
}