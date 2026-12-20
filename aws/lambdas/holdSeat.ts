/**
 * AWS Lambda Blueprint: HoldSeat / ConfirmSeat (DynamoDB conditional writes with 10-min TTL)
 * Ensures two browsers can never hold or book the exact same seat.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE_NAME = process.env.SEATS_TABLE_NAME!;

export async function holdSeatHandler(event: {
  eventId: string;
  seatId: string;
  actorId: string;
}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const holdUntil = nowSec + 600; // 10 minutes TTL

  const res = await ddb.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: `EVENT#${event.eventId}`, SK: `SEAT#${event.seatId}` },
      UpdateExpression: 'SET #status = :held, holdUntil = :ttl, heldBy = :actor',
      ConditionExpression:
        'attribute_not_exists(#status) OR #status = :avail OR (#status = :held AND holdUntil < :now)',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':avail': 'AVAILABLE',
        ':held': 'HELD',
        ':ttl': holdUntil,
        ':actor': event.actorId,
        ':now': nowSec,
      },
      ReturnValues: 'ALL_NEW',
    })
  );
  return res.Attributes;
}

export async function confirmSeatHandler(event: {
  eventId: string;
  seatId: string;
  actorId: string;
  guestName: string;
}) {
  const nowSec = Math.floor(Date.now() / 1000);
  const res = await ddb.send(
    new UpdateCommand({
      TableName: TABLE_NAME,
      Key: { PK: `EVENT#${event.eventId}`, SK: `SEAT#${event.seatId}` },
      UpdateExpression:
        'SET #status = :booked, bookedBy = :guest, bookedAt = :now REMOVE holdUntil, heldBy',
      ConditionExpression: '#status = :held AND heldBy = :actor AND holdUntil >= :now',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':held': 'HELD',
        ':booked': 'BOOKED',
        ':actor': event.actorId,
        ':guest': event.guestName,
        ':now': nowSec,
      },
      ReturnValues: 'ALL_NEW',
    })
  );
  return res.Attributes;
}
