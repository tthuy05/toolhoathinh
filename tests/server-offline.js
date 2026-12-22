// Preloaded exclusively by the isolated end-to-end test server and its workers.
import fs from "node:fs";
global.fetch = async (url, request) => {
  const mock =
    process.env.STUDIO_MOCK_PROVIDER === "1" &&
    url === "https://api.openai.com/v1/responses";
  fs.appendFileSync("requests.log", mock ? "mock\n" : "blocked\n");
  if (!mock) throw Error("Unexpected network request");
  const body = JSON.parse(request.body);
  if (
    body.model !== "offline-test" ||
    JSON.parse(body.input).source !== "Một con ong và một con bướm."
  )
    throw Error("Outside test scope");
  return Response.json({
    status: "completed",
    usage: { input_tokens: 220, output_tokens: 40 },
    output: [
      {
        content: [
          {
            type: "output_text",
            text: JSON.stringify({
              camera: "wide",
              intent: "introduce",
              subject: "butterfly",
            }),
          },
        ],
      },
    ],
  });
};
