import { handle } from "../../server/http.ts";

export async function GET(request: Request) {
  return handle(request);
}
