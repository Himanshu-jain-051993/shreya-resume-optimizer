import { exec } from 'child_process';
import fs from 'fs/promises';
import path from 'path';
import { existsSync } from 'fs';

// Helper to find soffice executable
function findSoffice() {
  if (process.platform === 'win32') {
    const paths = [
      'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
      'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe'
    ];
    for (const p of paths) {
      if (existsSync(p)) {
        return `"${p}"`;
      }
    }
    return 'soffice'; // Fall back to PATH
  }
  return 'soffice'; // Linux / macOS PATH
}

export async function buildPdf(docxBuffer) {
  // Ensure the workspace temp directory exists
  const tempDir = path.join(process.cwd(), '.temp');
  await fs.mkdir(tempDir, { recursive: true });

  const tempId = Math.random().toString(36).substring(7);
  const docxPath = path.join(tempDir, `temp_${tempId}.docx`);
  const pdfPath = path.join(tempDir, `temp_${tempId}.pdf`);

  try {
    // Write DOCX buffer to temporary file
    await fs.writeFile(docxPath, docxBuffer);

    // Find soffice
    const sofficePath = findSoffice();

    // Execute convert-to pdf command
    const cmd = `${sofficePath} --headless --convert-to pdf --outdir "${tempDir}" "${docxPath}"`;

    await new Promise((resolve, reject) => {
      exec(cmd, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`LibreOffice conversion failed: ${error.message}. Output: ${stdout}. Stderr: ${stderr}`));
        } else {
          resolve();
        }
      });
    });

    // Check if PDF was created and read it
    if (!existsSync(pdfPath)) {
      throw new Error(`PDF conversion succeeded but output file was not found at ${pdfPath}`);
    }

    const pdfBuffer = await fs.readFile(pdfPath);
    return pdfBuffer;

  } finally {
    // Clean up temporary files
    try {
      if (existsSync(docxPath)) await fs.unlink(docxPath);
      if (existsSync(pdfPath)) await fs.unlink(pdfPath);
    } catch (cleanupError) {
      console.error('Failed to clean up temporary PDF conversion files:', cleanupError);
    }
  }
}
