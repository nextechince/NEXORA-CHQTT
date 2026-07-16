import AWS from 'aws-sdk';
import { env } from './env';

AWS.config.update({
  accessKeyId: env.awsAccessKeyId,
  secretAccessKey: env.awsSecretAccessKey,
  region: env.awsRegion,
});

export const s3 = new AWS.S3();
export const s3Client = s3;

export const uploadFileToS3 = async (
  file: Buffer,
  key: string,
  contentType: string
): Promise<string> => {
  const params = {
    Bucket: env.awsS3Bucket,
    Key: key,
    Body: file,
    ContentType: contentType,
    ACL: 'public-read',
  };

  const result = await s3.upload(params).promise();
  return result.Location;
};

export const deleteFileFromS3 = async (key: string): Promise<void> => {
  const params = {
    Bucket: env.awsS3Bucket,
    Key: key,
  };

  await s3.deleteObject(params).promise();
};