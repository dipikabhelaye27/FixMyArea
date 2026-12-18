const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// Determine writable directory for uploads.
// On Vercel Serverless / AWS Lambda, the deployment directory (/var/task) is strictly read-only (EROFS).
// os.tmpdir() (/tmp) is the sanctioned writable temporary directory.
let uploadDir;
try {
  const localDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(localDir)) {
    fs.mkdirSync(localDir, { recursive: true });
  }
  // Verify write permission; will throw EROFS in read-only container
  fs.accessSync(localDir, fs.constants.W_OK);
  uploadDir = localDir;
} catch (e) {
  uploadDir = path.join(os.tmpdir(), 'fixmyarea_uploads');
  if (!fs.existsSync(uploadDir)) {
    try {
      fs.mkdirSync(uploadDir, { recursive: true });
    } catch (mkdirErr) {
      uploadDir = os.tmpdir();
    }
  }
}

const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'pw1sfe2t';
const API_KEY = process.env.CLOUDINARY_API_KEY || '844318645731772';
const API_SECRET = process.env.CLOUDINARY_API_SECRET || 'z2uUe56vHU7Ap0XDiN422nI3VGY';

cloudinary.config({
  cloud_name: CLOUD_NAME,
  api_key: API_KEY,
  api_secret: API_SECRET
});

// Configure Multer storage to safely use the writable uploadDir
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'fixmyarea-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

/**
 * Uploads a file to Cloudinary via signed REST API (fetch) with automatic fallback to local serving
 * @param {string} filePath - Absolute path to uploaded local file
 * @returns {Promise<string>} - Public accessible image URL
 */
const uploadToCloudinaryOrLocal = async (filePath) => {
  try {
    const folder = 'fixmyarea_reports';
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHash('sha1')
      .update(`folder=${folder}&timestamp=${timestamp}${API_SECRET}`)
      .digest('hex');

    const fileBuffer = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    const form = new FormData();
    form.append('file', new Blob([fileBuffer]), fileName);
    form.append('api_key', API_KEY);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(10000)
    });
    const result = await res.json();

    if (!res.ok || !result.secure_url) {
      throw new Error(result?.error?.message || `HTTP ${res.status}`);
    }

    console.log('✅ Uploaded to Cloudinary successfully:', result.secure_url);
    // Remove local temp file after successful upload to cloud
    try { fs.unlinkSync(filePath); } catch (e) {}
    return result.secure_url;
  } catch (cloudErr) {
    console.warn('⚠️ Cloudinary upload warning (using fallback):', cloudErr.message);
    const fileName = path.basename(filePath);
    return `/uploads/${fileName}`;
  }
};

module.exports = {
  upload,
  uploadToCloudinaryOrLocal,
  cloudinary,
  uploadDir
};

