


import { ChatGroq } from "@langchain/groq";
import { HumanMessage } from "@langchain/core/messages";

let model;

export async function CallChat(prompt) {
  if (!model) {
    model = new ChatGroq({
      apiKey: "",
      model: "llama-3.3-70b-versatile"
    });
  }

  const res = await model.invoke([new HumanMessage(prompt)]);
  return res.content;
}

