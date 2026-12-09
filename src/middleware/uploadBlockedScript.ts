import { FastifyRequest, FastifyReply } from 'fastify';
import fs from 'fs';

const folder = 'scripts'
const uploadDir = `${process.cwd()}/uploads/${folder}`;

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

export const upload = async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    const parts = request.parts();
    const fields: any = {};
    let uploadedFile: any = null;

    for await (const part of parts) {
      if (part.type === 'field') {
        fields[part.fieldname] = part.value;
      } else if (part.type === 'file') {
        if (!part.filename) {
          return reply.status(400).send({ error: 'Invalid file' });
        }

        const timestamp = Date.now();
        const filename = `${timestamp}_${part.filename}`;
        const filepath = `${uploadDir}/${filename}`;

        const buffer = await part.toBuffer();
        fs.writeFileSync(filepath, buffer);

        uploadedFile = {
          filename: filename,
          filepath: `${folder}/${filename}`,
          mimetype: part.mimetype,
          size: buffer.length
        };
      }
    }

    if (!uploadedFile) {
      return reply.status(400).send({ error: 'No file uploaded' });
    }

    // if (!fields.script_name) {
    //   return reply.status(400).send({ error: 'script_name is required' });
    // }

    (request as any).body = fields;
    (request as any).uploadedFile = uploadedFile;

  } catch (error) {
    console.error('File upload error:', error);
    return reply.status(400).send({ error: 'File upload failed' });
  }
};