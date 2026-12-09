import dotenv from "dotenv"
dotenv.config();
import AWS from "aws-sdk";
import db_config from "../../config";

const s3 = new AWS.S3({
  region: db_config.AWS_BUCKET.AWS_REGION,
  credentials: {
    accessKeyId: db_config.AWS_BUCKET.AWS_ACCESS_KEY_ID,
    secretAccessKey: db_config.AWS_BUCKET.AWS_SECRET_ACCESS_KEY!,
  },
});

class FileService {

  async createFileService(req: any, res: any) {
    try {

      const folder = decodeURIComponent((req.params as any).folder);
      const filename = decodeURIComponent((req.params as any).filename);

      const params = {
        Bucket: db_config.AWS_BUCKET.AWS_BUCKET_NAME as string,
        Key: `${folder}/${filename}`,
      };

      const head = await s3.headObject(params).promise();

      res.header('Content-Type', head.ContentType || 'application/octet-stream');
      res.header('Cache-Control', 'public, max-age=86400');

      const fileStream = s3.getObject(params).createReadStream();

      return res.send(fileStream);

    } catch (error) {
      console.error("S3 file fetch error:", error);
      return res.status(404).json({ error: "File not found" });
    }

  }

}

export default new FileService();
