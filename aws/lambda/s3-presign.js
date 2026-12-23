// AWS Lambda Handler: POST /s3/presign
// Generates a short-lived S3 Presigned PUT URL for portfolio image uploads.

const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({});
const BUCKET = process.env.PORTFOLIO_BUCKET;

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
};

exports.handler = async (event) => {
  try {
    const { key, contentType } = JSON.parse(event.body || '{}');
    if (!key || !contentType) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'key and contentType required' }) };
    }

    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      ContentType: contentType
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
    const publicUrl = `https://${BUCKET}.s3.amazonaws.com/${key}`;

    return { statusCode: 200, headers, body: JSON.stringify({ uploadUrl, publicUrl, key }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
