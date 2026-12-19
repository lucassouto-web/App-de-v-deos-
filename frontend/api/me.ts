import { handle } from "../server/http.js";

export async function GET(request: Request) {
  return handle(request);
}

export async function PUT(request: Request) {
  return handle(request);
}
