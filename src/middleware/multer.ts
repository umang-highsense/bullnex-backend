import { FastifyRequest, FastifyReply } from 'fastify';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';
import dotenv from 'dotenv';
import db_config from '../config';

dotenv.config();

const s3 = new S3Client({
  region: db_config.AWS_BUCKET.AWS_REGION,
  credentials: {
    accessKeyId: db_config.AWS_BUCKET.AWS_ACCESS_KEY_ID!,
    secretAccessKey: db_config.AWS_BUCKET.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET_NAME = db_config.AWS_BUCKET.AWS_BUCKET_NAME!;

const uploadFileHandler = (folder: string) => {

  const uploadToS3 = async (buffer: Buffer, key: string, mimetype: string) => {
    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
    });
    await s3.send(command);
    return `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
  };

  /**
   * ✅ Handle single file upload (optional)
   */
  const single = (fieldName: string, allowedMimeTypes?: string[]) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const fields: Record<string, any> = {};
      let file: any = null;

      try {
        const parts = request.parts();

        for await (const part of parts) {
          if (part.type === 'field') {
            fields[part.fieldname] = part.value;
          } else if (part.type === 'file' && part.fieldname === fieldName) {
            if (!part.filename) continue;

            // ✅ Validate MIME type if allowed types are specified
            if (allowedMimeTypes && allowedMimeTypes.length > 0) {
              if (!part.mimetype || !allowedMimeTypes.includes(part.mimetype)) {
                reply.status(400).send({
                  error: {
                    message: `Invalid file type. Only ${allowedMimeTypes.join(', ')} are allowed.`,
                    statusCode: 400,
                  },
                });
                return;
              }
            }

            const randomNumber = Math.floor(10000000 + Math.random() * 90000000); // 8-digit number
            const filename = `${folder}_${Date.now()}_${randomNumber}`;
            const key = `${folder}/${filename}`;
            const buffer = await part.toBuffer();

            // ✅ Upload to S3
            const fileUrl = await uploadToS3(buffer, key, part.mimetype);

            file = {
              name: filename,
              key,
              url: fileUrl,
              mimetype: part.mimetype,
              size: buffer.length,
            };
          }
        }

        (request as any).body = fields;
        (request as any).file = file;
        return;
      } catch (error) {
        console.error('Single upload error:', error);
        (request as any).body = fields;
        (request as any).file = null;
        return;
      }
    };
  };


  const array = (fieldName: string) => {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const fields: Record<string, any> = {};
      const files: any[] = [];

      try {
        const parts = request.parts();

        for await (const part of parts) {
          if (part.type === 'field') {
            fields[part.fieldname] = part.value;
          } else if (part.type === 'file' && part.fieldname === fieldName) {
            if (!part.filename) continue;

            const randomNumber = Math.floor(10000000 + Math.random() * 90000000); // 8-digit number
            const filename = `${folder}_${Date.now()}_${randomNumber}`;
            const key = `${folder}/${filename}`;
            const buffer = await part.toBuffer();

            // ✅ Upload to S3
            const fileUrl = await uploadToS3(buffer, key, part.mimetype);

            files.push({
              name: filename,
              key,
              url: fileUrl,
              mimetype: part.mimetype,
              size: buffer.length,
            });
          }
        }

        (request as any).body = fields;
        (request as any).files = files;
        return;
      } catch (error) {
        console.error('Array upload error:', error);
        (request as any).body = fields;
        (request as any).files = [];
        return;
      }
    };
  };

  return { single, array };
};

const image_validation = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp', 'image/svg+xml'];

export const uploadGlobalUpi = uploadFileHandler('global_upis').single('file');
export const uploadPaymentSs = uploadFileHandler('payment_screenshorts').single('file');
export const uploadVideoThumbnail = uploadFileHandler('video_thumbnails').single('file', image_validation);