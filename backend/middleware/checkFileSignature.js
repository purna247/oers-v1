const { fromBuffer } = require('file-type');

async function checkFileSignature(req, res, next) {
  if (!req.file) {
    return next(); // Multer might have errored or no file sent, let controller handle it
  }

  try {
    // We only enforce signature checks on .xlsx for now to prevent fake files
    if (req.file.originalname.toLowerCase().endsWith('.xlsx')) {
      const type = await fromBuffer(req.file.buffer);
      
      // If it's a text file disguised as xlsx, fileTypeFromBuffer returns undefined
      if (!type) {
        return res.status(400).json({ message: 'File signature invalid or file is corrupted' });
      }
      
      // XLSX can be structurally recognized as application/zip by file-type depending on exact signature layout
      if (type.ext !== 'xlsx' && type.ext !== 'zip') {
        return res.status(400).json({ message: `Invalid file byte signature: detected ${type.ext}, expected xlsx/zip` });
      }
    }
    
    // For .csv, perhaps add text validation if required, but for now we secure .xlsx
    next();
  } catch (err) {
    console.error('[MIDDLEWARE] File signature check failed:', err);
    return res.status(500).json({ message: 'Internal server error during file validation' });
  }
}

module.exports = checkFileSignature;
