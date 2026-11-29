// Paste this directly into the AWS Lambda console code editor.
// Runtime: Node.js 20.x (the AWS SDK v3 imports below are already
// included in that runtime — you do NOT need to upload any zip file
// or install any packages).

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  ScanCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE = "ResQFlowPatients";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
};

// Same rule-based triage logic as the frontend had — now it runs on
// the server so every client (patient, staff, doctor) sees the same
// score instead of each page computing its own.
function scoreSeverity(text) {
  const lower = (text || "").toLowerCase();
  const highRisk = ["chest pain", "unconscious", "bleeding", "not breathing", "seizure", "stroke"];
  const medRisk = ["fever", "vomiting", "dizziness", "fracture", "burn"];

  if (highRisk.some((w) => lower.includes(w))) {
    return { score: 9, label: "Critical", color: "red" };
  }
  if (medRisk.some((w) => lower.includes(w))) {
    return { score: 5, label: "Moderate", color: "yellow" };
  }
  return { score: 2, label: "Low", color: "green" };
}

function estimateWait(score) {
  if (score >= 8) return "5-10 min";
  if (score >= 4) return "20-35 min";
  return "45-60 min";
}

export const handler = async (event) => {
  const method = event.requestContext.http.method;

  if (method === "OPTIONS") {
    return { statusCode: 200, headers: CORS_HEADERS, body: "" };
  }

  try {
    if (method === "GET") {
      const result = await ddb.send(new ScanCommand({ TableName: TABLE }));
      const items = (result.Items || []).sort((a, b) => b.score - a.score);
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(items) };
    }

    if (method === "POST") {
      const body = JSON.parse(event.body || "{}");
      const { name, age, symptoms } = body;
      const { score, label, color } = scoreSeverity(symptoms);
      const id = "RQF-" + Math.floor(1000 + Math.random() * 9000);

      const item = {
        id,
        name,
        age,
        symptoms,
        score,
        label,
        color,
        estWait: estimateWait(score),
        status: "submitted", // submitted -> approved
        assignedDoctor: null,
        createdAt: new Date().toISOString(),
      };

      await ddb.send(new PutCommand({ TableName: TABLE, Item: item }));
      return { statusCode: 200, headers: CORS_HEADERS, body: JSON.stringify(item) };
    }

    if (method === "PATCH") {
      // Expects route /patients/{id}
      const id = event.pathParameters?.id;
      const body = JSON.parse(event.body || "{}");

      const updates = [];
      const names = {};
      const values = {};

      if (body.status) {
        updates.push("#s = :s");
        names["#s"] = "status";
        values[":s"] = body.status;
      }
      if (body.assignedDoctor !== undefined) {
        updates.push("assignedDoctor = :d");
        values[":d"] = body.assignedDoctor;
      }

      const result = await ddb.send(
        new UpdateCommand({
          TableName: TABLE,
          Key: { id },
          UpdateExpression: "SET " + updates.join(", "),
          ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
          ExpressionAttributeValues: values,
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
