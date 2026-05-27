const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

try {
  const doc = new PDFDocument();
  const regularFontPath = path.resolve(__dirname, '..', 'public', 'fonts', 'Roboto-Regular.ttf');
  console.log('Regular font exists:', fs.existsSync(regularFontPath));
  
  const buffer = fs.readFileSync(regularFontPath);
  doc.registerFont('Roboto-Regular', buffer);
  doc.font('Roboto-Regular');
  console.log('Successfully set Roboto-Regular using Buffer!');
} catch (err) {
  console.error('Error in PDFKit font registration with Buffer:', err);
}
