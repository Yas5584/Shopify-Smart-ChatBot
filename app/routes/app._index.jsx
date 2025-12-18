import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";

export const loader = async ({ request }) => {
  try {
    const authResult = await authenticate.admin(request);
    if (authResult instanceof Response) {
      return authResult;
    }
  } catch (error) {
    console.error("Auth error in index loader:", error);
  }
  return null;
};

export default function Index() {
 
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
