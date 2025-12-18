// import { CallChat } from "../services/llm.server";
// import { searchProducts, trackOrder, faqRag } from "../services/tools.server";
import { type ActionFunctionArgs } from "react-router";

export async function action({ request }: ActionFunctionArgs) {
  try {
    const body = await request.json();
    const message = body.message || "";
    const sessionId = body.sessionId || "";
    console.log(message, sessionId);

    if (!message.trim()) {
      return new Response(
        JSON.stringify({ success: false, error: "Message is required" }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

  }
  catch (error) {
    console.error("Error in chat action:", error);
    return new Response(
      JSON.stringify({ success: false, error: "Internal Server Error" }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
