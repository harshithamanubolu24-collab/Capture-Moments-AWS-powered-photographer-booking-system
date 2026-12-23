// AWS Lambda Handler: /bookings (GET, POST, PATCH)
// Prevents double booking on same photographerId + eventDate & publishes SNS alert.

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, PutCommand, QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { SNSClient, PublishCommand } = require('@aws-sdk/client-sns');

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sns = new SNSClient({});

const TABLE = process.env.BOOKINGS_TABLE;
const TOPIC_ARN = process.env.ALERTS_TOPIC_ARN;

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*'
};

exports.handler = async (event) => {
  const method = event.requestContext?.http?.method;

  try {
    if (method === 'GET') {
      const res = await ddb.send(new ScanCommand({ TableName: TABLE }));
      return { statusCode: 200, headers, body: JSON.stringify({ items: res.Items || [] }) };
    }

    if (method === 'POST') {
      const body = JSON.parse(event.body || '{}');
      // Check availability on GSI_PhotographerDate
      const existing = await ddb.send(new QueryCommand({
        TableName: TABLE,
        IndexName: 'GSI_PhotographerDate',
        KeyConditionExpression: 'photographerId = :pid AND eventDate = :dt',
        ExpressionAttributeValues: { ':pid': body.photographerId, ':dt': body.eventDate }
      }));

      const clash = (existing.Items || []).some(b => b.status === 'pending' || b.status === 'confirmed');
      if (clash) {
        return { statusCode: 409, headers, body: JSON.stringify({ error: 'Selected date is already booked.' }) };
      }

      const item = {
        ...body,
        id: body.id || `CM-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
        status: 'pending',
        createdAt: new Date().toISOString()
      };

      await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));

      if (TOPIC_ARN) {
        await sns.send(new PublishCommand({
          TopicArn: TOPIC_ARN,
          Subject: `New Capturing Moments Booking ${item.id}`,
          Message: `Customer ${item.customerName} requested ${item.packageName} on ${item.eventDate}.`
        }));
      }

      return { statusCode: 201, headers, body: JSON.stringify(item) };
    }

    if (method === 'PATCH') {
      const id = event.pathParameters?.id;
      const body = JSON.parse(event.body || '{}');
      await ddb.send(new UpdateCommand({
        TableName: TABLE,
        Key: { id },
        UpdateExpression: 'SET #st = :st, photographerNote = :note',
        ExpressionAttributeNames: { '#st': 'status' },
        ExpressionAttributeValues: { ':st': body.status, ':note': body.photographerNote || '' }
      }));
      return { statusCode: 200, headers, body: JSON.stringify({ ok: true, id, status: body.status }) };
    }

    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
