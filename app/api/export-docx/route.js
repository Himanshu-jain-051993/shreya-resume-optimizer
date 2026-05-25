import { NextResponse } from 'next/server';
import { buildDocx } from '@/lib/docx-builder';

export async function POST(req) {
  try {
    const { resume } = await req.json();
    if (!resume) {
      return NextResponse.json({ error: 'Resume JSON is required' }, { status: 400 });
    }

    const docxBuffer = await buildDocx(resume);

    const companyName = resume.meta?.jd_company || 'Tailored';
    const safeCompany = companyName.replace(/[^a-zA-Z0-9-_]/g, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Shreya_Palit_${safeCompany}_${dateStr}.docx`;

    return new Response(docxBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });

  } catch (error) {
    console.error('Error exporting DOCX:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
