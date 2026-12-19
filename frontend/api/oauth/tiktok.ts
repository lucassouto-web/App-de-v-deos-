import { handle } from "../../server/http.js";

export async function GET(request: Request) {
  return handle(request);
}
