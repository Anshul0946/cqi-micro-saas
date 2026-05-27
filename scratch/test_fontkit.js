const fontkit = require('fontkit');
const path = require('path');

try {
  const fontPath = path.resolve(__dirname, '..', 'public', 'fonts', 'Roboto-Regular.ttf');
  console.log('Testing font loading at path:', fontPath);
  const font = fontkit.openSync(fontPath);
  console.log('Font loaded successfully! Family name:', font.familyName);
} catch (err) {
  console.error('Error loading font via fontkit:', err);
}
