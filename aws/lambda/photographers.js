// AWS Lambda Handler: /photographers (GET) & /photographers/{id}/status (PATCH)

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.PHOTOGRAPHERS_TABLE;

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
};

exports.handler = async (event) => {
  const method = event.requestContext?.http?.method;
  try {
    if (method === 'GET') {
      const status = event.queryStringParameters?.status || 'approved';
      const res = await ddb.send(new QueryCommand({
        TableName: TABLE,
        IndexName: 'GSI_ApprovalStatus',
        KeyConditionExpression: 'approvalStatus = :s',
        ExpressionAttributeValues: { ':s': status }
      }));
      return { statusCode: 200, headers, body: JSON.stringify({ items: res.Items || [] }) };
    }

    if (method === 'PATCH') {
      const id = event.pathParameters?.id;
      const body = JSON.parse(event.body || '{}');
      await ddb.send(new UpdateCommand({
        TableName: TABLE,
        Key: { id },
        UpdateExpression: 'SET approvalStatus = :st, adminFeedback = :fb',
        ExpressionAttributeValues: { ':st': body.approvalStatus, ':fb': body.adminFeedback || '' }
      }));
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true, id, approvalStatus: body.approvalStatus }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
