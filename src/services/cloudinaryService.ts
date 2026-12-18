import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

// Cloudinary configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/** Upload image to Cloudinary */
async function uploadImage(
  buffer: Buffer,
  folder: string,
  transformation?: any
): Promise<{
  url: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  size: number;
}> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: folder,
        resource_type: "image",
        ...transformation,
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else if (result && typeof result === "object") {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            width: result.width,
            height: result.height,
            format: result.format,
            size: result.bytes,
          });
        } else {
          reject(new Error("Unexpected Cloudinary response format"));
        }
      }
    );

    // Convert buffer to readable stream
    const readableStream = Readable.from(buffer);
    readableStream.pipe(uploadStream);
  });
}

/** Upload avatar image (with circular crop transformation) */
async function uploadAvatar(
  buffer: Buffer,
  userId: string
): Promise<{
  url: string;
  publicId: string;
  transformation: {
    width: number;
    height: number;
    crop: string;
    gravity: string;
  };
}> {
  const result = await uploadImage(
    buffer,
    `avatars/${userId}`,
    {
      width: 400,
      height: 400,
      crop: "fill",
      gravity: "face",
    }
  );

  return {
    url: result.url,
    publicId: result.publicId,
    transformation: {
      width: 200,
      height: 200,
      crop: "fill",
      gravity: "face",
    },
  };
}

/** Upload product image */
async function uploadProductImage(
  buffer: Buffer,
  productId: string,
  variant?: "main" | "gallery" | "thumbnail"
): Promise<{
  url: string;
  publicId: string;
  transformation: any;
}> {
  const folder = `products/${productId}`;
  const baseResult = await uploadImage(buffer, folder, {
    width: 800,
    height: 800,
    crop: "fill",
    folder,
  });

  let transformation: any = {
    width: 800,
    height: 800,
    crop: "fill",
  };

  if (variant === "thumbnail") {
    transformation = {
      width: 300,
      height: 300,
      crop: "thumb",
      gravity: "face",
    };
  } else if (variant === "gallery") {
    transformation = {
      width: 600,
      height: 600,
      crop: "fill",
    };
  }

  return {
    url: baseResult.url,
    publicId: baseResult.publicId,
    transformation,
  };
}

/** Delete image from Cloudinary */
async function deleteImage(publicId: string): Promise<boolean> {
  const result = await cloudinary.uploader.destroy(publicId);
  return result.result === "ok";
}

export default {
  uploadImage,
  uploadAvatar,
  uploadProductImage,
  deleteImage,
};