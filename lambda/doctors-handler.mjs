// Paste this directly into the AWS Lambda console code editor.
// Runtime: Node.js 20.x (no upload needed — same as patients-handler).

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE = "ResQFlowDoctors";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET,PATCH,OPTIONS",
};

export const handler = async (event) => {
  const method = event.requestContext.http.method;

  if (method === "OPTIONS") {
    return { statusCode: 200, headers: CORS_HEADERS, body: "" };
  }

  try {
    if (method === "GET") {
      const result = await ddb.send(new ScanCommand({ TableName: TABLE }));
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(result.Items || []) };
    }

    if (method === "PATCH") {
      // Expects route /doctors/{name}
      const name = decodeURIComponent(event.pathParameters?.name || "");
      const body = JSON.parse(event.body || "{}");

      const result = await ddb.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { name },
          UpdateExpression: "SET #s = :s",
          ExpressionAttributeNames: { "#s": "status" },
          ExpressionAttributeValues: { ":s": body.status },
          ReturnValues: "ALL_NEW",
        })
      );

      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(result.Attributes) };
    }

    return { statusCode: 405, headers: CORS_HEADERS, body: "Method not allowed" };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, headers: CORS_HEADERS, body: JSON.stringify({ error: err.message }) };
  }
};
