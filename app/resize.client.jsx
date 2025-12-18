import { useEffect } from "react";
import { useAppBridge } from "@shopify/shopify-app-react-router/react";

export default function ResizeApp() {
  const app = useAppBridge();

  useEffect(() => {
    if (!app) return;

    function resize() {
      app?.frame?.resize({
        height: document.body.scrollHeight,
      });
    }

    resize();
    window.addEventListener("resize", resize);

    return () => window.removeEventListener("resize", resize);
  }, [app]);

  return null;
}
