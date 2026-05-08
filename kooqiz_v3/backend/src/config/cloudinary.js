/**
 * src/config/cloudinary.js
 * Configuration Cloudinary pour l'upload d'images
 */

const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/* ---- Storage Cloudinary pour les produits ---- */
const productStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:         `${process.env.CLOUDINARY_FOLDER || 'kooqiz'}/products`,
    allowed_formats:['jpg', 'jpeg', 'png', 'webp', 'avif'],
    transformation: [
      { width: 800, height: 600, crop: 'fill', gravity: 'auto', quality: 'auto:good' },
    ],
    public_id: `product_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  }),
});

/* ---- Storage local (fallback si pas de Cloudinary) ---- */
const localStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/products/'),
  filename:    (req, file, cb) => {
    const ext  = file.originalname.split('.').pop();
    cb(null, `product_${Date.now()}.${ext}`);
  },
});

/* ---- Filtre MIME ---- */
const imageFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/avif'];
  if (!allowed.includes(file.mimetype)) {
    return cb(new Error('Format d\'image non supporté. Utilisez JPG, PNG ou WebP.'), false);
  }
  cb(null, true);
};

/* ---- Upload multer (Cloudinary si configuré, sinon local) ---- */
const useCloudinary = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY    &&
  process.env.CLOUDINARY_API_SECRET
);

const uploadProduct = multer({
  storage:   useCloudinary ? productStorage : localStorage,
  fileFilter: imageFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 },
});

/* ---- Supprimer une image Cloudinary ---- */
async function deleteCloudinaryImage(publicId) {
  if (!useCloudinary || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.error('Erreur suppression Cloudinary:', err.message);
  }
}

module.exports = { cloudinary, uploadProduct, deleteCloudinaryImage, useCloudinary };
