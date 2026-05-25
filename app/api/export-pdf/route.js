import { NextResponse } from 'next/server';
import { buildDocx } from '@/lib/docx-builder';
import { buildPdf } from '@/lib/pdf-builder';

export async function POST(req) {
  try {
    const { resume } = await req.json();
    if (!resume) {
      return NextResponse.json({ error: 'Resume JSON is required' }, { status: 400 });
    }

    // Generate DOCX buffer
    const docxBuffer = await buildDocx(resume);

    // Convert to PDF
    let pdfBuffer;
    try {
      pdfBuffer = await buildPdf(docxBuffer);
    } catch (pdfError) {
      console.error('PDF Conversion error:', pdfError);
      return NextResponse.json({
        error: `PDF generation failed. Note: A local installation of LibreOffice is required on the host system to convert and export to PDF. Details: ${pdfError.message}`
      }, { status: 500 });
    }

    const companyName = resume.meta?.jd_company || 'Tailored';
    const safeCompany = companyName.replace(/[^a-zA-Z0-9-_]/g, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `Shreya_Palit_${safeCompany}_${dateStr}.pdf`;

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });

  } catch (error) {
    console.error('Error exporting PDF:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
